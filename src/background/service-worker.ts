// Chrome Extension Service Worker for Web Time Tracker
// Handles tab switching detection and maintains persistent state

// Type definitions (inline for Service Worker compatibility)
interface TimeEntry {
  domain: string;
  url: string;
  startTime: number;
  endTime: number;
  duration: number;
  isActive: boolean;
}

interface TabState {
  tabId: number;
  url: string;
  domain: string;
  startTime: number;
  isActive: boolean;
}

interface CurrentState {
  currentTab: TabState | null;
  lastUpdate: number;
}

interface DailyUsage {
  date: string;
  totalTime: number;
  domains: Record<string, number>;
  entries: TimeEntry[];
}

interface Settings {
  privacyMode: 'full' | 'domain-only' | 'disabled';
  excludedDomains: string[];
  domainLimits: Record<string, number>;
  language: 'en' | 'ja';
}

const STORAGE_KEYS = {
  CURRENT_STATE: 'current_state',
  SETTINGS: 'settings',
  DAILY_PREFIX: 'timetrack_daily_'
} as const;

function getDailyStorageKey(date?: Date): string {
  const targetDate = date || new Date();
  const dateStr = targetDate.toISOString().split('T')[0];
  return `${STORAGE_KEYS.DAILY_PREFIX}${dateStr}`;
}

// Simple LimitManager implementation for Service Worker
class SimpleLimitManager {
  private readonly STORAGE_KEY_LIMITS = 'domain_limits';
  private readonly STORAGE_KEY_WARNINGS = 'daily_warnings';
  private readonly DEFAULT_WARNING_THRESHOLDS = [80, 90, 100];
  private warningsSentToday: Set<string> = new Set();

  constructor() {
    this.loadTodaysWarnings();
  }

  async checkDomainLimit(domain: string): Promise<void> {
    try {
      const limitMinutes = await this.getDomainLimit(domain);
      if (limitMinutes === null) return;

      const currentUsage = await this.getCurrentDomainUsage(domain);
      const dailyLimit = limitMinutes * 60 * 1000; // Convert to milliseconds
      const percentageUsed = (currentUsage / dailyLimit) * 100;

      // Check if we need to send a warning
      const warningThreshold = this.shouldSendWarning(domain, percentageUsed);
      if (warningThreshold !== null) {
        await this.sendLimitWarning(domain, warningThreshold, currentUsage, dailyLimit);
      }
    } catch (error) {
      console.error('Error checking domain limit:', error);
    }
  }

  private async getDomainLimit(domain: string): Promise<number | null> {
    try {
      const result = await chrome.storage.local.get(this.STORAGE_KEY_LIMITS);
      const limits = result[this.STORAGE_KEY_LIMITS] || {};
      return limits[domain] || null;
    } catch (error) {
      console.error('Error getting domain limit:', error);
      return null;
    }
  }

  private async getCurrentDomainUsage(domain: string): Promise<number> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const storageKey = `timetrack_daily_${today}`;
      
      const result = await chrome.storage.local.get(storageKey);
      const dailyData = result[storageKey];
      
      if (!dailyData || !dailyData.domains) {
        return 0;
      }

      return dailyData.domains[domain] || 0;
    } catch (error) {
      console.error('Error getting current domain usage:', error);
      return 0;
    }
  }

  private shouldSendWarning(domain: string, percentageUsed: number): number | null {
    const warningKey = (threshold: number) => `${domain}_${threshold}`;
    
    for (const threshold of this.DEFAULT_WARNING_THRESHOLDS) {
      if (percentageUsed >= threshold && !this.warningsSentToday.has(warningKey(threshold))) {
        this.warningsSentToday.add(warningKey(threshold));
        this.saveTodaysWarnings();
        return threshold;
      }
    }
    
    return null;
  }

  private async sendLimitWarning(domain: string, threshold: number, currentUsage: number, dailyLimit: number): Promise<void> {
    try {
      const timeRemaining = Math.max(0, dailyLimit - currentUsage);
      const isOverLimit = currentUsage >= dailyLimit;
      
      let title: string;
      let message: string;
      
      if (isOverLimit) {
        title = `⛔ Time Limit Exceeded`;
        message = `You've exceeded your daily limit for ${domain}.`;
      } else {
        title = `⚠️ Time Limit Warning (${threshold}%)`;
        message = `You've used ${threshold}% of your daily limit for ${domain}.`;
      }

      // Try to send browser notification
      try {
        await chrome.notifications.create({
          type: 'basic',
          iconUrl: 'icons/icon-48.png',
          title,
          message
        });
      } catch (notificationError) {
        console.log('Browser notifications not available');
      }

      console.warn(`LimitManager Warning: ${title} - ${message}`);
    } catch (error) {
      console.error('Error sending limit warning:', error);
    }
  }

  private async loadTodaysWarnings(): Promise<void> {
    try {
      const result = await chrome.storage.local.get(this.STORAGE_KEY_WARNINGS);
      const warnings = result[this.STORAGE_KEY_WARNINGS] || [];
      this.warningsSentToday = new Set(warnings);
    } catch (error) {
      console.error('Error loading today\'s warnings:', error);
      this.warningsSentToday = new Set();
    }
  }

  private async saveTodaysWarnings(): Promise<void> {
    try {
      await chrome.storage.local.set({
        [this.STORAGE_KEY_WARNINGS]: Array.from(this.warningsSentToday)
      });
    } catch (error) {
      console.error('Error saving today\'s warnings:', error);
    }
  }

  async resetDailyLimits(): Promise<void> {
    try {
      this.warningsSentToday.clear();
      await chrome.storage.local.set({
        [this.STORAGE_KEY_WARNINGS]: []
      });
      console.log('Daily limits reset');
    } catch (error) {
      console.error('Error resetting daily limits:', error);
    }
  }
}

class ServiceWorkerManager {
  private currentTab: TabState | null = null;
  private heartbeatAlarmName = 'heartbeat';
  private readonly HEARTBEAT_INTERVAL = 1; // 1 minute
  private trackingStartTime: number | null = null;
  private limitManager: SimpleLimitManager;

  constructor() {
    this.limitManager = new SimpleLimitManager();
    this.setupEventListeners();
    this.setupHeartbeat();
    this.restoreState();
    this.setupMidnightReset();
  }

  private setupEventListeners(): void {
    // Tab activation (switching to a different tab)
    chrome.tabs.onActivated.addListener((activeInfo) => {
      this.handleTabSwitch(activeInfo.tabId);
    });

    // Tab updates (URL changes, page loads)
    chrome.tabs.onUpdated.addListener((tabId, changeInfo, tab) => {
      // Only handle complete page loads with URL
      if (changeInfo.status === 'complete' && tab.url) {
        this.handleTabUpdate(tabId, tab.url);
      }
    });

    // Tab removal
    chrome.tabs.onRemoved.addListener((tabId) => {
      this.handleTabRemoved(tabId);
    });

    // Window focus changes
    chrome.windows.onFocusChanged.addListener((windowId) => {
      if (windowId === chrome.windows.WINDOW_ID_NONE) {
        // Browser lost focus
        this.handleBrowserFocusLost();
      } else {
        // Browser gained focus
        this.handleBrowserFocusGained(windowId);
      }
    });

    // Alarm listener for heartbeat and midnight reset
    chrome.alarms.onAlarm.addListener((alarm) => {
      if (alarm.name === this.heartbeatAlarmName) {
        this.handleHeartbeat();
      } else if (alarm.name === 'midnight_reset') {
        this.handleMidnightReset();
      }
    });

    // Message listener for content script communication
    chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
      this.handleMessage(message, sender, sendResponse);
      return true; // Keep message channel open for async response
    });
  }

  private async handleTabSwitch(tabId: number): Promise<void> {
    try {
      // Stop tracking current tab
      if (this.currentTab) {
        await this.stopTracking();
      }

      // Get new tab info and start tracking
      const tab = await chrome.tabs.get(tabId);
      if (tab.url && this.isTrackableUrl(tab.url)) {
        await this.startTracking(tabId, tab.url);
      }
    } catch (error) {
      console.error('Error handling tab switch:', error);
    }
  }

  private async handleTabUpdate(tabId: number, url: string): Promise<void> {
    try {
      // If this is the current active tab and URL changed
      if (this.currentTab && this.currentTab.tabId === tabId) {
        if (this.isTrackableUrl(url)) {
          // URL changed on current tab - restart tracking
          await this.stopTracking();
          await this.startTracking(tabId, url);
        } else {
          // URL is not trackable - stop tracking
          await this.stopTracking();
        }
      }
    } catch (error) {
      console.error('Error handling tab update:', error);
    }
  }

  private async handleTabRemoved(tabId: number): Promise<void> {
    try {
      if (this.currentTab && this.currentTab.tabId === tabId) {
        await this.stopTracking();
      }
    } catch (error) {
      console.error('Error handling tab removal:', error);
    }
  }

  private async handleBrowserFocusLost(): Promise<void> {
    try {
      if (this.currentTab) {
        this.currentTab.isActive = false;
        await this.saveCurrentState();
      }
    } catch (error) {
      console.error('Error handling browser focus lost:', error);
    }
  }

  private async handleBrowserFocusGained(windowId: number): Promise<void> {
    try {
      // Get the active tab in the focused window
      const tabs = await chrome.tabs.query({ active: true, windowId });
      if (tabs.length > 0 && tabs[0].id) {
        await this.handleTabSwitch(tabs[0].id);
      }
    } catch (error) {
      console.error('Error handling browser focus gained:', error);
    }
  }

  private async startTracking(tabId: number, url: string): Promise<void> {
    const domain = this.extractDomain(url);
    const now = Date.now();

    this.currentTab = {
      tabId,
      url,
      domain,
      startTime: now,
      isActive: true
    };

    this.trackingStartTime = now;
    await this.saveCurrentState();
    
    // Notify content script to start activity detection
    try {
      await chrome.tabs.sendMessage(tabId, {
        type: 'START_TRACKING',
        domain,
        url,
        startTime: now
      });
    } catch (error) {
      // Content script might not be ready yet, that's okay
      console.log('Content script not ready for tracking notification');
    }

    console.log(`Started tracking: ${domain}`);
  }

  private async stopTracking(): Promise<void> {
    if (!this.currentTab) return;

    const now = Date.now();
    const duration = now - this.currentTab.startTime;

    // Notify content script to stop tracking
    try {
      await chrome.tabs.sendMessage(this.currentTab.tabId, {
        type: 'STOP_TRACKING'
      });
    } catch (error) {
      // Tab might be closed or content script not available
      console.log('Could not notify content script of tracking stop');
    }

    // Only save if tracking duration is meaningful (> 1 second)
    if (duration > 1000) {
      await this.saveTimeEntry({
        domain: this.currentTab.domain,
        url: this.currentTab.url,
        startTime: this.currentTab.startTime,
        endTime: now,
        duration,
        isActive: this.currentTab.isActive
      });
    }

    console.log(`Stopped tracking: ${this.currentTab.domain}, Duration: ${Math.round(duration / 1000)}s`);
    this.currentTab = null;
    this.trackingStartTime = null;
    await this.saveCurrentState();
  }

  private extractDomain(url: string): string {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch {
      return 'unknown';
    }
  }

  private isTrackableUrl(url: string): boolean {
    // Don't track chrome:// pages, extensions, or other internal pages
    return url.startsWith('http://') || url.startsWith('https://');
  }

  private async saveTimeEntry(entry: TimeEntry): Promise<void> {
    try {
      const storageKey = getDailyStorageKey();
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      
      const result = await chrome.storage.local.get(storageKey);
      const dailyData: DailyUsage = result[storageKey] || {
        date: today,
        totalTime: 0,
        domains: {},
        entries: []
      };

      // Add new entry
      dailyData.entries.push(entry);
      dailyData.totalTime += entry.duration;
      dailyData.domains[entry.domain] = (dailyData.domains[entry.domain] || 0) + entry.duration;

      await chrome.storage.local.set({ [storageKey]: dailyData });
      
      // Check domain limits after saving
      await this.checkDomainLimits(entry.domain);
    } catch (error) {
      console.error('Error saving time entry:', error);
    }
  }

  private async saveCurrentState(): Promise<void> {
    try {
      const state: CurrentState = {
        currentTab: this.currentTab,
        lastUpdate: Date.now()
      };
      await chrome.storage.local.set({
        [STORAGE_KEYS.CURRENT_STATE]: state
      });
    } catch (error) {
      console.error('Error saving current state:', error);
    }
  }

  private async restoreState(): Promise<void> {
    try {
      const result = await chrome.storage.local.get(STORAGE_KEYS.CURRENT_STATE);
      const state: CurrentState = result[STORAGE_KEYS.CURRENT_STATE];

      if (state && state.currentTab) {
        // Check if the state is recent (within 10 minutes)
        const timeSinceUpdate = Date.now() - state.lastUpdate;
        if (timeSinceUpdate < 10 * 60 * 1000) {
          // Restore the tracking state
          this.currentTab = state.currentTab;
          console.log('Restored tracking state:', this.currentTab?.domain);
        }
      }

      // Get current active tab to ensure we're tracking correctly
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs.length > 0 && tabs[0].id && tabs[0].url) {
        await this.handleTabSwitch(tabs[0].id);
      }
    } catch (error) {
      console.error('Error restoring state:', error);
    }
  }

  private setupHeartbeat(): void {
    // Create recurring alarm for heartbeat
    chrome.alarms.create(this.heartbeatAlarmName, {
      delayInMinutes: this.HEARTBEAT_INTERVAL,
      periodInMinutes: this.HEARTBEAT_INTERVAL
    });
  }

  private async handleMessage(message: any, sender: chrome.runtime.MessageSender, sendResponse: (response?: any) => void): Promise<void> {
    try {
      switch (message.type) {
        case 'ACTIVITY_UPDATE':
          await this.handleActivityUpdate(message.isActive, sender.tab?.id);
          sendResponse({ success: true });
          break;
          
        case 'GET_CURRENT_SESSION':
          sendResponse({
            success: true,
            session: this.currentTab,
            duration: this.currentTab ? Date.now() - this.currentTab.startTime : 0
          });
          break;
          
        case 'PAUSE_TRACKING':
          if (this.currentTab) {
            this.currentTab.isActive = false;
            await this.saveCurrentState();
          }
          sendResponse({ success: true });
          break;
          
        case 'RESUME_TRACKING':
          if (this.currentTab) {
            this.currentTab.isActive = true;
            await this.saveCurrentState();
          }
          sendResponse({ success: true });
          break;
          
        case 'ACTIVITY_HEARTBEAT':
          await this.handleActivityHeartbeat(message, sender.tab?.id);
          sendResponse({ success: true });
          break;
          
        default:
          sendResponse({ success: false, error: 'Unknown message type' });
      }
    } catch (error) {
      console.error('Error handling message:', error);
      sendResponse({ success: false, error: error instanceof Error ? error.message : 'Unknown error' });
    }
  }

  private async handleActivityUpdate(isActive: boolean, tabId?: number): Promise<void> {
    if (this.currentTab && tabId === this.currentTab.tabId) {
      this.currentTab.isActive = isActive;
      await this.saveCurrentState();
      console.log(`Activity update: ${this.currentTab.domain} is ${isActive ? 'active' : 'inactive'}`);
    }
  }

  private async handleActivityHeartbeat(message: any, tabId?: number): Promise<void> {
    if (this.currentTab && tabId === this.currentTab.tabId) {
      // Update activity state
      this.currentTab.isActive = message.isActive;
      
      // Validate that we're tracking the correct URL
      if (message.url && this.currentTab.url !== message.url) {
        console.log(`URL changed from ${this.currentTab.url} to ${message.url}`);
        // URL changed, restart tracking
        await this.stopTracking();
        await this.startTracking(tabId, message.url);
      } else {
        await this.saveCurrentState();
      }
      
      // Log detailed activity info
      console.log(`Activity heartbeat: ${message.domain} - ${message.isActive ? 'active' : 'inactive'} (${Math.round(message.timeSinceActivity / 1000)}s since activity)`);
    }
  }

  private async handleHeartbeat(): Promise<void> {
    try {
      // Update current state timestamp
      if (this.currentTab) {
        await this.saveCurrentState();
      }

      // Verify we're still tracking the correct tab
      const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
      if (tabs.length > 0 && tabs[0].id) {
        const activeTabId = tabs[0].id;
        
        // If we think we're tracking a different tab, correct it
        if (!this.currentTab || this.currentTab.tabId !== activeTabId) {
          await this.handleTabSwitch(activeTabId);
        }
      }

      console.log('Heartbeat: Service Worker alive');
    } catch (error) {
      console.error('Error in heartbeat:', error);
    }
  }

  private async checkDomainLimits(domain: string): Promise<void> {
    await this.limitManager.checkDomainLimit(domain);
  }

  private setupMidnightReset(): void {
    // Calculate time until next midnight
    const now = new Date();
    const tomorrow = new Date(now);
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(0, 0, 0, 0);
    
    const msUntilMidnight = tomorrow.getTime() - now.getTime();
    const minutesUntilMidnight = Math.ceil(msUntilMidnight / (1000 * 60));
    
    // Set alarm for midnight reset
    chrome.alarms.create('midnight_reset', {
      delayInMinutes: minutesUntilMidnight,
      periodInMinutes: 24 * 60 // Repeat every 24 hours
    });
  }

  private async handleMidnightReset(): Promise<void> {
    try {
      await this.limitManager.resetDailyLimits();
      console.log('ServiceWorker: Daily limits reset at midnight');
    } catch (error) {
      console.error('Error handling midnight reset:', error);
    }
  }
}

// Initialize the Service Worker Manager
const serviceWorkerManager = new ServiceWorkerManager();

// Handle Service Worker installation
chrome.runtime.onInstalled.addListener((details) => {
  console.log('Web Time Tracker installed:', details.reason);
  
  if (details.reason === 'install') {
    // First time installation
    const defaultSettings: Settings = {
      privacyMode: 'domain-only',
      excludedDomains: [],
      domainLimits: {},
      language: 'en'
    };
    chrome.storage.local.set({
      [STORAGE_KEYS.SETTINGS]: defaultSettings
    });
  }
});

// Handle Service Worker startup
chrome.runtime.onStartup.addListener(() => {
  console.log('Web Time Tracker started');
});