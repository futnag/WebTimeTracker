// TimeTracker Service - Core time tracking functionality
// Handles start/stop/pause functionality and session management
export class TimeTracker {
    constructor() {
        this.currentSession = null;
        this.trackingInterval = null;
        this.TRACKING_INTERVAL = 5000; // 5 seconds
        this.VISIBILITY_CHECK_INTERVAL = 1000; // 1 second for visibility checks
        this.visibilityInterval = null;
        this.isPageVisible = true;
        this.lastVisibilityChange = Date.now();
        this.setupVisibilityDetection();
    }
    /**
     * Start tracking time for a specific URL
     */
    async startTracking(url) {
        try {
            // Stop any existing tracking
            if (this.currentSession) {
                await this.stopTracking();
            }
            const domain = this.extractDomain(url);
            const now = Date.now();
            this.currentSession = {
                domain,
                url,
                startTime: now,
                isActive: this.isPageVisible,
                lastActivityTime: now
            };
            // Start the tracking interval
            this.startTrackingInterval();
            console.log(`TimeTracker: Started tracking ${domain}`);
        }
        catch (error) {
            console.error('Error starting tracking:', error);
        }
    }
    /**
     * Stop tracking and save the current session
     */
    async stopTracking() {
        try {
            if (!this.currentSession) {
                return;
            }
            const now = Date.now();
            const totalDuration = now - this.currentSession.startTime;
            // Only save sessions longer than 1 second
            if (totalDuration > 1000) {
                const timeEntry = {
                    domain: this.currentSession.domain,
                    url: this.currentSession.url,
                    startTime: this.currentSession.startTime,
                    endTime: now,
                    duration: totalDuration,
                    isActive: this.currentSession.isActive
                };
                await this.saveTimeEntry(timeEntry);
                console.log(`TimeTracker: Stopped tracking ${this.currentSession.domain}, Duration: ${Math.round(totalDuration / 1000)}s`);
            }
            // Clean up
            this.stopTrackingInterval();
            this.currentSession = null;
        }
        catch (error) {
            console.error('Error stopping tracking:', error);
        }
    }
    /**
     * Pause tracking (when page becomes inactive)
     */
    pauseTracking() {
        if (this.currentSession) {
            this.currentSession.isActive = false;
            console.log(`TimeTracker: Paused tracking for ${this.currentSession.domain}`);
        }
    }
    /**
     * Resume tracking (when page becomes active again)
     */
    resumeTracking() {
        if (this.currentSession) {
            this.currentSession.isActive = true;
            this.currentSession.lastActivityTime = Date.now();
            console.log(`TimeTracker: Resumed tracking for ${this.currentSession.domain}`);
        }
    }
    /**
     * Get current tracking session info
     */
    getCurrentSession() {
        return this.currentSession;
    }
    /**
     * Check if currently tracking
     */
    isTracking() {
        return this.currentSession !== null;
    }
    /**
     * Get current session duration
     */
    getCurrentDuration() {
        if (!this.currentSession) {
            return 0;
        }
        return Date.now() - this.currentSession.startTime;
    }
    /**
     * Setup Page Visibility API detection
     */
    setupVisibilityDetection() {
        // Check if we're in a browser environment
        if (typeof document !== 'undefined') {
            document.addEventListener('visibilitychange', () => {
                const now = Date.now();
                this.lastVisibilityChange = now;
                if (document.hidden) {
                    this.isPageVisible = false;
                    this.pauseTracking();
                }
                else {
                    this.isPageVisible = true;
                    this.resumeTracking();
                }
            });
            // Start visibility monitoring interval
            this.visibilityInterval = window.setInterval(() => {
                this.checkVisibilityState();
            }, this.VISIBILITY_CHECK_INTERVAL);
        }
    }
    /**
     * Check current visibility state and update tracking accordingly
     */
    checkVisibilityState() {
        if (typeof document !== 'undefined') {
            const isCurrentlyVisible = !document.hidden;
            if (isCurrentlyVisible !== this.isPageVisible) {
                this.isPageVisible = isCurrentlyVisible;
                if (isCurrentlyVisible) {
                    this.resumeTracking();
                }
                else {
                    this.pauseTracking();
                }
            }
        }
    }
    /**
     * Start the main tracking interval
     */
    startTrackingInterval() {
        if (this.trackingInterval) {
            clearInterval(this.trackingInterval);
        }
        this.trackingInterval = window.setInterval(() => {
            this.updateTrackingState();
        }, this.TRACKING_INTERVAL);
    }
    /**
     * Stop the main tracking interval
     */
    stopTrackingInterval() {
        if (this.trackingInterval) {
            clearInterval(this.trackingInterval);
            this.trackingInterval = null;
        }
    }
    /**
     * Update tracking state during interval checks
     */
    updateTrackingState() {
        if (!this.currentSession) {
            return;
        }
        const now = Date.now();
        // Update last activity time if page is visible and active
        if (this.isPageVisible && this.currentSession.isActive) {
            this.currentSession.lastActivityTime = now;
        }
        // Log current state for debugging
        const duration = Math.round((now - this.currentSession.startTime) / 1000);
        console.log(`TimeTracker: ${this.currentSession.domain} - ${duration}s (${this.currentSession.isActive ? 'active' : 'inactive'})`);
    }
    /**
     * Extract domain from URL
     */
    extractDomain(url) {
        try {
            const urlObj = new URL(url);
            return urlObj.hostname;
        }
        catch {
            return 'unknown';
        }
    }
    /**
     * Save time entry to storage
     */
    async saveTimeEntry(entry) {
        try {
            const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
            const storageKey = `timetrack_daily_${today}`;
            // Get existing data for today
            const result = await chrome.storage.local.get(storageKey);
            const dailyData = result[storageKey] || {
                date: today,
                totalTime: 0,
                domains: {},
                entries: []
            };
            // Add new entry
            dailyData.entries.push(entry);
            dailyData.totalTime += entry.duration;
            // Update domain totals
            if (dailyData.domains[entry.domain]) {
                dailyData.domains[entry.domain] += entry.duration;
            }
            else {
                dailyData.domains[entry.domain] = entry.duration;
            }
            // Save back to storage
            await chrome.storage.local.set({ [storageKey]: dailyData });
            console.log(`TimeTracker: Saved entry for ${entry.domain} (${Math.round(entry.duration / 1000)}s)`);
        }
        catch (error) {
            console.error('Error saving time entry:', error);
            throw error;
        }
    }
    /**
     * Cleanup resources
     */
    cleanup() {
        this.stopTrackingInterval();
        if (this.visibilityInterval) {
            clearInterval(this.visibilityInterval);
            this.visibilityInterval = null;
        }
    }
}
// Export singleton instance for use across the extension
export const timeTracker = new TimeTracker();
//# sourceMappingURL=time-tracker.js.map