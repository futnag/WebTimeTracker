// StorageManager - Handles all chrome.storage operations with error handling and retry logic
export class StorageManager {
    constructor() {
        this.MAX_RETRIES = 3;
        this.RETRY_DELAY = 1000; // 1 second
    }
    /**
     * Save usage data for a specific date
     */
    async saveUsageData(date, data) {
        const storageKey = `timetrack_daily_${date}`;
        await this.setWithRetry(storageKey, data);
    }
    /**
     * Load usage data for a specific date
     */
    async loadUsageData(date) {
        const storageKey = `timetrack_daily_${date}`;
        const result = await this.getWithRetry(storageKey);
        return result || null;
    }
    /**
     * Get usage data for today
     */
    async getTodayUsage() {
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
    async addTimeEntry(entry) {
        const today = new Date().toISOString().split('T')[0];
        const dailyData = await this.getTodayUsage();
        // Add the new entry
        dailyData.entries.push(entry);
        dailyData.totalTime += entry.duration;
        // Update domain totals
        if (dailyData.domains[entry.domain]) {
            dailyData.domains[entry.domain] += entry.duration;
        }
        else {
            dailyData.domains[entry.domain] = entry.duration;
        }
        await this.saveUsageData(today, dailyData);
    }
    /**
     * Get usage data for a date range
     */
    async getUsageRange(startDate, endDate) {
        const results = [];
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
    async getDomainTotal(domain, days = 1) {
        const endDate = new Date();
        const startDate = new Date();
        startDate.setDate(endDate.getDate() - days + 1);
        const usageData = await this.getUsageRange(startDate.toISOString().split('T')[0], endDate.toISOString().split('T')[0]);
        return usageData.reduce((total, day) => {
            return total + (day.domains[domain] || 0);
        }, 0);
    }
    /**
     * Save settings
     */
    async saveSettings(settings) {
        await this.setWithRetry('settings', settings);
    }
    /**
     * Load settings
     */
    async loadSettings() {
        const result = await this.getWithRetry('settings');
        if (result) {
            return result;
        }
        // Return default settings
        const defaultSettings = {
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
    async cleanupOldData(keepDays = 7) {
        try {
            const cutoffDate = new Date();
            cutoffDate.setDate(cutoffDate.getDate() - keepDays);
            // Get all storage keys
            const allData = await chrome.storage.local.get(null);
            const keysToDelete = [];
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
        }
        catch (error) {
            console.error('Error cleaning up old data:', error);
        }
    }
    /**
     * Get storage usage information
     */
    async getStorageInfo() {
        try {
            const usage = await chrome.storage.local.getBytesInUse();
            const quota = chrome.storage.local.QUOTA_BYTES;
            return {
                used: usage,
                available: quota - usage,
                percentage: (usage / quota) * 100
            };
        }
        catch (error) {
            console.error('Error getting storage info:', error);
            return { used: 0, available: 0, percentage: 0 };
        }
    }
    /**
     * Export all data as JSON
     */
    async exportData() {
        try {
            const allData = await chrome.storage.local.get(null);
            return JSON.stringify(allData, null, 2);
        }
        catch (error) {
            console.error('Error exporting data:', error);
            throw new Error('Failed to export data');
        }
    }
    /**
     * Get data with retry logic
     */
    async getWithRetry(key) {
        for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
            try {
                const result = await chrome.storage.local.get(key);
                return result[key];
            }
            catch (error) {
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
    async setWithRetry(key, value) {
        for (let attempt = 1; attempt <= this.MAX_RETRIES; attempt++) {
            try {
                await chrome.storage.local.set({ [key]: value });
                return;
            }
            catch (error) {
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
    delay(ms) {
        return new Promise(resolve => setTimeout(resolve, ms));
    }
}
// Export singleton instance
export const storageManager = new StorageManager();
//# sourceMappingURL=storage-manager.js.map