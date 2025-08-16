// StorageManager - Handles all chrome.storage operations with error handling and retry logic

interface TimeEntry {
  domain: string;
  url: string;
  startTime: number;
  endTime: number;
  duration: number;
  isActive: boolean;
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

export class StorageManager {
  private readonly MAX_RETRIES = 3;
  private readonly RETRY_DELAY = 1000; // 1 second

  /**
   * Save usage data for a specific date
   */
  public async saveUsageData(date: string, data: DailyUsage): Promise<void> {
    const storageKey = `timetrack_daily_${date}`;
    await this.setWithRetry(storageKey, data);
  }

  /**
   * Load usage data for a specific date
   */
  public async loadUsageData(date: string): Promise<DailyUsage | null> {
    const storageKey = `timetrack_daily_${date}`;
    const result = await this.getWithRetry(storageKey);
    return result || null;
  }

  /**
   * Get usage data for today
   */
  public async getTodayUsage(): Promise<DailyUsage> {
    const today = new Date().toISOString().split('T')[0];
    const existing = await this.loadUsageData(today);
    
    if (existing) {
      return existing;
    }

    // Return empty data structure for today
    return {
      date: today,
      totalTime: 0,
      domains: {},
      entries: []
    };
  }

  /**
   * Add a time entry to today's data
   */
  public async addTimeEntry(entry: TimeEntry): Promise<void> {
    const today = new Date().toISOString().split('T')[0];
    const dailyData = await this.getTodayUsage();

    // Add the new entry
    dailyData.entries.push(entry);
    dailyData.totalTime += entry.duration;
    
    // Update domain totals
    if (dailyData.domains[entry.domain]) {
      dailyData.domains[entry.domain] += entry.duration;
    } else {
      dailyData.domains[entry.domain] = entry.duration;
    }

    await this.saveUsageData(today, dailyData);
  }

  /**
   * Get usage data for a date range
   */
  public async getUsageRange(startDate: string, endDate: string): Promise<DailyUsage[]> {
    const results: DailyUsage[] = [];
    const start = new Date(startDate);
    const end = new Date(endDate);
    
    for (let date = new Date(start); date <= end; date.setDate(date.getDate() + 1)) {
      const dateStr = date.toISOString().split('T')[0];
      const data = await this.loadUsageData(dateStr);
      if (data) {
        results.push(data);
      }
    }
    
    return results;
  }

  /**
   * Get total time for a domain across date range
   */
  public async getDomainTotal(domain: string, days: number = 1): Promise<number> {
    const endDate = new Date();
    const startDate = new Date();
    startDate.setDate(endDate.getDate() - days + 1);
    
    const usageData = await this.getUsageRange(
      startDate.toISOString().split('T')[0],
      endDate.toISOString().split('T')[0]
    );
    
    return usageData.reduce((total, day) => {
      return total + (day.domains[domain] || 0);
    }, 0);
  }

  /**
   * Save settings
   */
  public async saveSettings(settings: Settings): Promise<void> {
    await this.setWithRetry('settings', settings);
  }

  /**
   * Load settings
   */
  public async loadSettings(): Promise<Settings> {
    const result = await this.getWithRetry('settings');
    
    if (result) {
      return result;
    }

    // Return default settings
    const defaultSettings: Settings = {
      privacyMode: 'domain-only',
      excludedDomains: [],
      domainLimits: {},
      language: 'en'
    };

    await this.saveSettings(defaultSettings);
    return defaultSettings;
  }

  /**
   * Clean up old data (keep only last N days)
   */
  public async cleanupOldData(keepDays: number = 7): Promise<void> {
    try {
      const cutoffDate = new Date();
      cutoffDate.setDate(cutoffDate.getDate() - keepDays);
      
      // Get all storage keys
      const allData = await chrome.storage.local.get(null);
      const keysToDelete: string[] = [];
      
      for (const key in allData) {
        if (key.startsWith('timetrack_daily_')) {
          const dateStr = key.replace('timetrack_daily_', '');
          const keyDate = new Date(dateStr);
          
          if (keyDate < cutoffDate) {
            keysToDelete.push(key);
          }
        }
      }
      
      if (keysToDelete.length > 0) {
        await chrome.storage.local.remove(keysToDelete);
        console.log(`Cleaned up ${keysToDelete.length} old data entries`);
      }
    } catch (error) {
      console.error('Error cleaning up old data:', error);
    }
  }

  /**
   * Get storage usage information
   */
  public async getStorageInfo(): Promise<{ used: number; available: number; percentage: number }> {
    try {
      const usage = await chrome.storage.local.getBytesInUse();
      const quota = chrome.storage.local.QUOTA_BYTES;
      
      return {
        used: usage,
        available: quota - usage,
        percentage: (usage / quota) * 100
      };
    } catch (error) {
      console.error('Error getting storage info:', error);
      return { used: 0, available: 0, percentage: 0 };
    }
  }

  /**
   * Export all data as JSON
   */
  public async exportData(): Promise<string> {
    try {
      const allData = await chrome.storage.local.get(null);
      return JSON.stringify(allData, null, 2);
    } catch (error) {
      console.error('Error exporting data:', error);
      throw new Error('Failed to export data');
    }
  }

  /**
   * Get data with retry logic
   */
  private async getWithRetry(key: string): Promise<any> {
    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        const result = await chrome.storage.local.get(key);
        return result[key];
      } catch (error) {
        console.error(`Storage get attempt ${attempt} failed:`, error);
        
        if (attempt === this.MAX_RETRIES) {
          throw error;
        }
        
        await this.delay(this.RETRY_DELAY * attempt);
      }
    }
  }

  /**
   * Set data with retry logic
   */
  private async setWithRetry(key: string, value: any): Promise<void> {
    for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
      try {
        await chrome.storage.local.set({ [key]: value });
        return;
      } catch (error) {
        console.error(`Storage set attempt ${attempt} failed:`, error);
        
        if (attempt === this.MAX_RETRIES) {
          throw error;
        }
        
        await this.delay(this.RETRY_DELAY * attempt);
      }
    }
  }

  /**
   * Delay helper for retry logic
   */
  private delay(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }
}

// Export singleton instance
export const storageManager = new StorageManager();