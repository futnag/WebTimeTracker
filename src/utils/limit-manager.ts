// LimitManager - Handles domain limit checking and enforcement
// Provides real-time limit monitoring and warning notifications

interface DomainLimit {
  domain: string;
  limitMinutes: number; // Daily limit in minutes
  warningThresholds: number[]; // Percentage thresholds for warnings (e.g., [80, 90, 100])
}

interface LimitStatus {
  domain: string;
  currentUsage: number; // Current usage in milliseconds
  dailyLimit: number; // Daily limit in milliseconds
  percentageUsed: number; // Percentage of limit used
  isOverLimit: boolean;
  timeRemaining: number; // Time remaining in milliseconds
  nextWarningThreshold?: number; // Next warning threshold percentage
}

interface LimitWarning {
  domain: string;
  threshold: number; // Percentage threshold that was reached
  currentUsage: number;
  dailyLimit: number;
  timeRemaining: number;
  isOverLimit: boolean;
}

export class LimitManager {
  private readonly DEFAULT_WARNING_THRESHOLDS = [80, 90, 100];
  private readonly STORAGE_KEY_LIMITS = 'domain_limits';
  private readonly STORAGE_KEY_WARNINGS = 'daily_warnings';
  private warningsSentToday: Set<string> = new Set(); // Track warnings sent today

  constructor() {
    this.loadTodaysWarnings();
  }

  /**
   * Set daily limit for a domain
   */
  public async setDomainLimit(domain: string, limitMinutes: number): Promise<void> {
    try {
      const limits = await this.getAllDomainLimits();
      limits[domain] = limitMinutes;
      
      await chrome.storage.local.set({
        [this.STORAGE_KEY_LIMITS]: limits
      });
      
      console.log(`LimitManager: Set limit for ${domain}: ${limitMinutes} minutes`);
    } catch (error) {
      console.error('Error setting domain limit:', error);
      throw error;
    }
  }

  /**
   * Remove limit for a domain
   */
  public async removeDomainLimit(domain: string): Promise<void> {
    try {
      const limits = await this.getAllDomainLimits();
      delete limits[domain];
      
      await chrome.storage.local.set({
        [this.STORAGE_KEY_LIMITS]: limits
      });
      
      console.log(`LimitManager: Removed limit for ${domain}`);
    } catch (error) {
      console.error('Error removing domain limit:', error);
      throw error;
    }
  }

  /**
   * Get all domain limits
   */
  public async getAllDomainLimits(): Promise<Record<string, number>> {
    try {
      const result = await chrome.storage.local.get(this.STORAGE_KEY_LIMITS);
      return result[this.STORAGE_KEY_LIMITS] || {};
    } catch (error) {
      console.error('Error getting domain limits:', error);
      return {};
    }
  }

  /**
   * Get limit for a specific domain
   */
  public async getDomainLimit(domain: string): Promise<number | null> {
    try {
      const limits = await this.getAllDomainLimits();
      return limits[domain] || null;
    } catch (error) {
      console.error('Error getting domain limit:', error);
      return null;
    }
  }

  /**
   * Check current limit status for a domain
   */
  public async checkLimitStatus(domain: string): Promise<LimitStatus | null> {
    try {
      const limitMinutes = await this.getDomainLimit(domain);
      if (limitMinutes === null) {
        return null; // No limit set for this domain
      }

      const dailyLimit = limitMinutes * 60 * 1000; // Convert to milliseconds
      const currentUsage = await this.getCurrentDomainUsage(domain);
      const percentageUsed = (currentUsage / dailyLimit) * 100;
      const isOverLimit = currentUsage >= dailyLimit;
      const timeRemaining = Math.max(0, dailyLimit - currentUsage);
      
      // Find next warning threshold
      const nextWarningThreshold = this.getNextWarningThreshold(domain, percentageUsed);

      const status: LimitStatus = {
        domain,
        currentUsage,
        dailyLimit,
        percentageUsed,
        isOverLimit,
        timeRemaining
      };

      if (nextWarningThreshold !== undefined) {
        status.nextWarningThreshold = nextWarningThreshold;
      }

      return status;
    } catch (error) {
      console.error('Error checking limit status:', error);
      return null;
    }
  }

  /**
   * Check if domain is over its limit
   */
  public async isDomainOverLimit(domain: string): Promise<boolean> {
    const status = await this.checkLimitStatus(domain);
    return status ? status.isOverLimit : false;
  }

  /**
   * Monitor domain usage and trigger warnings
   */
  public async monitorDomainUsage(domain: string): Promise<LimitWarning | null> {
    try {
      const status = await this.checkLimitStatus(domain);
      if (!status) {
        return null; // No limit set
      }

      // Check if we need to send a warning
      const warningThreshold = this.shouldSendWarning(domain, status.percentageUsed);
      if (warningThreshold !== null) {
        const warning: LimitWarning = {
          domain: status.domain,
          threshold: warningThreshold,
          currentUsage: status.currentUsage,
          dailyLimit: status.dailyLimit,
          timeRemaining: status.timeRemaining,
          isOverLimit: status.isOverLimit
        };

        await this.sendLimitWarning(warning);
        return warning;
      }

      return null;
    } catch (error) {
      console.error('Error monitoring domain usage:', error);
      return null;
    }
  }

  /**
   * Reset daily limits (called at midnight)
   */
  public async resetDailyLimits(): Promise<void> {
    try {
      // Clear today's warnings
      this.warningsSentToday.clear();
      await chrome.storage.local.set({
        [this.STORAGE_KEY_WARNINGS]: []
      });
      
      console.log('LimitManager: Daily limits reset');
    } catch (error) {
      console.error('Error resetting daily limits:', error);
    }
  }

  /**
   * Get current domain usage for today
   */
  private async getCurrentDomainUsage(domain: string): Promise<number> {
    try {
      const today = new Date().toISOString().split('T')[0];
      const storageKey = `timetrack_daily_${today}`;
      
      const result = await chrome.storage.local.get(storageKey);
      const dailyData = result[storageKey];
      
      if (!dailyData || !dailyData.domains) {
        return 0;
      }

      // Check if domain data exists and has totalTime property
      const domainData = dailyData.domains[domain];
      if (typeof domainData === 'number') {
        // Legacy format: domain -> number
        return domainData;
      } else if (domainData && typeof domainData === 'object' && domainData.totalTime) {
        // New format: domain -> { totalTime, activeTime, inactiveTime }
        return domainData.totalTime;
      }

      return 0;
    } catch (error) {
      console.error('Error getting current domain usage:', error);
      return 0;
    }
  }

  /**
   * Check if we should send a warning for the current usage percentage
   */
  private shouldSendWarning(domain: string, percentageUsed: number): number | null {
    const warningKey = (threshold: number) => `${domain}_${threshold}`;
    
    for (const threshold of this.DEFAULT_WARNING_THRESHOLDS) {
      if (percentageUsed >= threshold && !this.warningsSentToday.has(warningKey(threshold))) {
        // Mark this warning as sent
        this.warningsSentToday.add(warningKey(threshold));
        this.saveTodaysWarnings();
        return threshold;
      }
    }
    
    return null;
  }

  /**
   * Get the next warning threshold that hasn't been reached yet
   */
  private getNextWarningThreshold(domain: string, percentageUsed: number): number | undefined {
    const warningKey = (threshold: number) => `${domain}_${threshold}`;
    
    for (const threshold of this.DEFAULT_WARNING_THRESHOLDS) {
      if (percentageUsed < threshold && !this.warningsSentToday.has(warningKey(threshold))) {
        return threshold;
      }
    }
    
    return undefined;
  }

  /**
   * Send limit warning notification
   */
  private async sendLimitWarning(warning: LimitWarning): Promise<void> {
    try {
      const timeRemainingStr = this.formatDuration(warning.timeRemaining);
      const currentUsageStr = this.formatDuration(warning.currentUsage);
      
      let title: string;
      let message: string;
      
      if (warning.isOverLimit) {
        title = `⛔ Time Limit Exceeded`;
        message = `You've exceeded your daily limit for ${warning.domain}.\nTime used: ${currentUsageStr}`;
      } else {
        title = `⚠️ Time Limit Warning (${warning.threshold}%)`;
        message = `You've used ${warning.threshold}% of your daily limit for ${warning.domain}.\nTime remaining: ${timeRemainingStr}`;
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
        console.log('Browser notifications not available, using console warning');
      }

      // Always log to console as fallback
      console.warn(`LimitManager Warning: ${title} - ${message}`);
      
      // Send message to popup if it's open
      try {
        chrome.runtime.sendMessage({
          type: 'LIMIT_WARNING',
          warning
        });
      } catch (messageError) {
        // Popup might not be open, that's okay
      }

    } catch (error) {
      console.error('Error sending limit warning:', error);
    }
  }

  /**
   * Load today's warnings from storage
   */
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

  /**
   * Save today's warnings to storage
   */
  private async saveTodaysWarnings(): Promise<void> {
    try {
      await chrome.storage.local.set({
        [this.STORAGE_KEY_WARNINGS]: Array.from(this.warningsSentToday)
      });
    } catch (error) {
      console.error('Error saving today\'s warnings:', error);
    }
  }

  /**
   * Format duration in milliseconds to human readable string
   */
  private formatDuration(milliseconds: number): string {
    const seconds = Math.floor(milliseconds / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (hours > 0) {
      const remainingMinutes = minutes % 60;
      return `${hours}h ${remainingMinutes}m`;
    } else if (minutes > 0) {
      const remainingSeconds = seconds % 60;
      return `${minutes}m ${remainingSeconds}s`;
    } else {
      return `${seconds}s`;
    }
  }

  /**
   * Get all domains with limits and their current status
   */
  public async getAllLimitStatuses(): Promise<LimitStatus[]> {
    try {
      const limits = await this.getAllDomainLimits();
      const statuses: LimitStatus[] = [];
      
      for (const domain of Object.keys(limits)) {
        const status = await this.checkLimitStatus(domain);
        if (status) {
          statuses.push(status);
        }
      }
      
      return statuses.sort((a, b) => b.percentageUsed - a.percentageUsed);
    } catch (error) {
      console.error('Error getting all limit statuses:', error);
      return [];
    }
  }

  /**
   * Check if any domain is approaching or over its limit
   */
  public async checkAllLimits(): Promise<LimitWarning[]> {
    try {
      const limits = await this.getAllDomainLimits();
      const warnings: LimitWarning[] = [];
      
      for (const domain of Object.keys(limits)) {
        const warning = await this.monitorDomainUsage(domain);
        if (warning) {
          warnings.push(warning);
        }
      }
      
      return warnings;
    } catch (error) {
      console.error('Error checking all limits:', error);
      return [];
    }
  }
}

// Export singleton instance
export const limitManager = new LimitManager();