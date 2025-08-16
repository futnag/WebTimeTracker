// LimitManager - Handles domain limit checking and enforcement
// Provides real-time limit monitoring and warning notifications
export class LimitManager {
    constructor() {
        this.DEFAULT_WARNING_THRESHOLDS = [80, 90, 100];
        this.STORAGE_KEY_LIMITS = 'domain_limits';
        this.STORAGE_KEY_WARNINGS = 'daily_warnings';
        this.warningsSentToday = new Set(); // Track warnings sent today
        this.loadTodaysWarnings();
    }
    /**
     * Set daily limit for a domain
     */
    async setDomainLimit(domain, limitMinutes) {
        try {
            const limits = await this.getAllDomainLimits();
            limits[domain] = limitMinutes;
            await chrome.storage.local.set({
                [this.STORAGE_KEY_LIMITS]: limits
            });
            console.log(`LimitManager: Set limit for ${domain}: ${limitMinutes} minutes`);
        }
        catch (error) {
            console.error('Error setting domain limit:', error);
            throw error;
        }
    }
    /**
     * Remove limit for a domain
     */
    async removeDomainLimit(domain) {
        try {
            const limits = await this.getAllDomainLimits();
            delete limits[domain];
            await chrome.storage.local.set({
                [this.STORAGE_KEY_LIMITS]: limits
            });
            console.log(`LimitManager: Removed limit for ${domain}`);
        }
        catch (error) {
            console.error('Error removing domain limit:', error);
            throw error;
        }
    }
    /**
     * Get all domain limits
     */
    async getAllDomainLimits() {
        try {
            const result = await chrome.storage.local.get(this.STORAGE_KEY_LIMITS);
            return result[this.STORAGE_KEY_LIMITS] || {};
        }
        catch (error) {
            console.error('Error getting domain limits:', error);
            return {};
        }
    }
    /**
     * Get limit for a specific domain
     */
    async getDomainLimit(domain) {
        try {
            const limits = await this.getAllDomainLimits();
            return limits[domain] || null;
        }
        catch (error) {
            console.error('Error getting domain limit:', error);
            return null;
        }
    }
    /**
     * Check current limit status for a domain
     */
    async checkLimitStatus(domain) {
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
            const status = {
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
        }
        catch (error) {
            console.error('Error checking limit status:', error);
            return null;
        }
    }
    /**
     * Check if domain is over its limit
     */
    async isDomainOverLimit(domain) {
        const status = await this.checkLimitStatus(domain);
        return status ? status.isOverLimit : false;
    }
    /**
     * Monitor domain usage and trigger warnings
     */
    async monitorDomainUsage(domain) {
        try {
            const status = await this.checkLimitStatus(domain);
            if (!status) {
                return null; // No limit set
            }
            // Check if we need to send a warning
            const warningThreshold = this.shouldSendWarning(domain, status.percentageUsed);
            if (warningThreshold !== null) {
                const warning = {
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
        }
        catch (error) {
            console.error('Error monitoring domain usage:', error);
            return null;
        }
    }
    /**
     * Reset daily limits (called at midnight)
     */
    async resetDailyLimits() {
        try {
            // Clear today's warnings
            this.warningsSentToday.clear();
            await chrome.storage.local.set({
                [this.STORAGE_KEY_WARNINGS]: []
            });
            console.log('LimitManager: Daily limits reset');
        }
        catch (error) {
            console.error('Error resetting daily limits:', error);
        }
    }
    /**
     * Get current domain usage for today
     */
    async getCurrentDomainUsage(domain) {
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
            }
            else if (domainData && typeof domainData === 'object' && domainData.totalTime) {
                // New format: domain -> { totalTime, activeTime, inactiveTime }
                return domainData.totalTime;
            }
            return 0;
        }
        catch (error) {
            console.error('Error getting current domain usage:', error);
            return 0;
        }
    }
    /**
     * Check if we should send a warning for the current usage percentage
     */
    shouldSendWarning(domain, percentageUsed) {
        const warningKey = (threshold) => `${domain}_${threshold}`;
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
    getNextWarningThreshold(domain, percentageUsed) {
        const warningKey = (threshold) => `${domain}_${threshold}`;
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
    async sendLimitWarning(warning) {
        try {
            const timeRemainingStr = this.formatDuration(warning.timeRemaining);
            const currentUsageStr = this.formatDuration(warning.currentUsage);
            let title;
            let message;
            if (warning.isOverLimit) {
                title = `⛔ Time Limit Exceeded`;
                message = `You've exceeded your daily limit for ${warning.domain}.\nTime used: ${currentUsageStr}`;
            }
            else {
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
            }
            catch (notificationError) {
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
            }
            catch (messageError) {
                // Popup might not be open, that's okay
            }
        }
        catch (error) {
            console.error('Error sending limit warning:', error);
        }
    }
    /**
     * Load today's warnings from storage
     */
    async loadTodaysWarnings() {
        try {
            const result = await chrome.storage.local.get(this.STORAGE_KEY_WARNINGS);
            const warnings = result[this.STORAGE_KEY_WARNINGS] || [];
            this.warningsSentToday = new Set(warnings);
        }
        catch (error) {
            console.error('Error loading today\'s warnings:', error);
            this.warningsSentToday = new Set();
        }
    }
    /**
     * Save today's warnings to storage
     */
    async saveTodaysWarnings() {
        try {
            await chrome.storage.local.set({
                [this.STORAGE_KEY_WARNINGS]: Array.from(this.warningsSentToday)
            });
        }
        catch (error) {
            console.error('Error saving today\'s warnings:', error);
        }
    }
    /**
     * Format duration in milliseconds to human readable string
     */
    formatDuration(milliseconds) {
        const seconds = Math.floor(milliseconds / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        if (hours > 0) {
            const remainingMinutes = minutes % 60;
            return `${hours}h ${remainingMinutes}m`;
        }
        else if (minutes > 0) {
            const remainingSeconds = seconds % 60;
            return `${minutes}m ${remainingSeconds}s`;
        }
        else {
            return `${seconds}s`;
        }
    }
    /**
     * Get all domains with limits and their current status
     */
    async getAllLimitStatuses() {
        try {
            const limits = await this.getAllDomainLimits();
            const statuses = [];
            for (const domain of Object.keys(limits)) {
                const status = await this.checkLimitStatus(domain);
                if (status) {
                    statuses.push(status);
                }
            }
            return statuses.sort((a, b) => b.percentageUsed - a.percentageUsed);
        }
        catch (error) {
            console.error('Error getting all limit statuses:', error);
            return [];
        }
    }
    /**
     * Check if any domain is approaching or over its limit
     */
    async checkAllLimits() {
        try {
            const limits = await this.getAllDomainLimits();
            const warnings = [];
            for (const domain of Object.keys(limits)) {
                const warning = await this.monitorDomainUsage(domain);
                if (warning) {
                    warnings.push(warning);
                }
            }
            return warnings;
        }
        catch (error) {
            console.error('Error checking all limits:', error);
            return [];
        }
    }
}
// Export singleton instance
export const limitManager = new LimitManager();
//# sourceMappingURL=limit-manager.js.map