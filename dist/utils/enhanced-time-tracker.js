// Enhanced TimeTracker with precision features and activity detection integration
// Integrates activity detection data and implements adaptive tracking intervals
export class EnhancedTimeTracker {
    constructor() {
        this.currentSession = null;
        this.trackingInterval = null;
        this.currentTrackingInterval = 5000; // Start with 5 seconds for active
        this.ACTIVE_INTERVAL = 5000; // 5 seconds when active
        this.INACTIVE_INTERVAL = 30000; // 30 seconds when inactive
        this.lastSaveTime = 0;
        this.SAVE_INTERVAL = 60000; // Save every minute
        this.setupMessageListener();
    }
    /**
     * Start enhanced tracking with activity detection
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
                isActive: true,
                lastActivityTime: now,
                totalActiveTime: 0,
                totalInactiveTime: 0,
                activitySegments: [{
                        startTime: now,
                        endTime: now,
                        isActive: true
                    }]
            };
            this.lastSaveTime = now;
            this.startAdaptiveTracking();
            console.log(`EnhancedTimeTracker: Started tracking ${domain} with activity detection`);
        }
        catch (error) {
            console.error('Error starting enhanced tracking:', error);
        }
    }
    /**
     * Stop tracking and save with activity breakdown
     */
    async stopTracking() {
        try {
            if (!this.currentSession) {
                return;
            }
            const now = Date.now();
            // Close the current activity segment
            this.closeCurrentActivitySegment(now);
            // Calculate totals
            const totalDuration = now - this.currentSession.startTime;
            const { activeTime, inactiveTime } = this.calculateActivityTotals();
            // Only save sessions longer than 1 second
            if (totalDuration > 1000) {
                const timeEntry = {
                    domain: this.currentSession.domain,
                    url: this.currentSession.url,
                    startTime: this.currentSession.startTime,
                    endTime: now,
                    duration: totalDuration,
                    isActive: this.currentSession.isActive,
                    activeTime,
                    inactiveTime
                };
                await this.saveEnhancedTimeEntry(timeEntry);
                console.log(`EnhancedTimeTracker: Stopped tracking ${this.currentSession.domain}`);
                console.log(`  Total: ${Math.round(totalDuration / 1000)}s, Active: ${Math.round(activeTime / 1000)}s, Inactive: ${Math.round(inactiveTime / 1000)}s`);
            }
            // Clean up
            this.stopAdaptiveTracking();
            this.currentSession = null;
        }
        catch (error) {
            console.error('Error stopping enhanced tracking:', error);
        }
    }
    /**
     * Update activity state from content script
     */
    updateActivityState(isActive, timestamp) {
        if (!this.currentSession)
            return;
        const wasActive = this.currentSession.isActive;
        if (wasActive !== isActive) {
            // Activity state changed, close current segment and start new one
            this.closeCurrentActivitySegment(timestamp);
            this.startNewActivitySegment(isActive, timestamp);
            // Update tracking interval based on activity
            this.adjustTrackingInterval(isActive);
            console.log(`EnhancedTimeTracker: Activity changed to ${isActive ? 'active' : 'inactive'}`);
        }
        this.currentSession.isActive = isActive;
        this.currentSession.lastActivityTime = timestamp;
    }
    /**
     * Get current session with activity breakdown
     */
    getCurrentSession() {
        if (!this.currentSession)
            return null;
        // Update totals before returning
        const now = Date.now();
        const { activeTime, inactiveTime } = this.calculateActivityTotals(now);
        return {
            ...this.currentSession,
            totalActiveTime: activeTime,
            totalInactiveTime: inactiveTime
        };
    }
    /**
     * Get current duration breakdown
     */
    getCurrentDurationBreakdown() {
        if (!this.currentSession) {
            return { total: 0, active: 0, inactive: 0 };
        }
        const now = Date.now();
        const total = now - this.currentSession.startTime;
        const { activeTime, inactiveTime } = this.calculateActivityTotals(now);
        return { total, active: activeTime, inactive: inactiveTime };
    }
    /**
     * Setup message listener for activity updates
     */
    setupMessageListener() {
        // This would be used in Service Worker context
        // Content script communication would be handled differently
    }
    /**
     * Start adaptive tracking with interval adjustment
     */
    startAdaptiveTracking() {
        this.adjustTrackingInterval(true); // Start with active interval
        this.startTrackingInterval();
    }
    /**
     * Stop adaptive tracking
     */
    stopAdaptiveTracking() {
        if (this.trackingInterval) {
            clearInterval(this.trackingInterval);
            this.trackingInterval = null;
        }
    }
    /**
     * Adjust tracking interval based on activity state
     */
    adjustTrackingInterval(isActive) {
        const newInterval = isActive ? this.ACTIVE_INTERVAL : this.INACTIVE_INTERVAL;
        if (newInterval !== this.currentTrackingInterval) {
            this.currentTrackingInterval = newInterval;
            // Restart interval with new timing
            if (this.trackingInterval) {
                this.stopAdaptiveTracking();
                this.startTrackingInterval();
            }
            console.log(`EnhancedTimeTracker: Adjusted interval to ${newInterval / 1000}s (${isActive ? 'active' : 'inactive'})`);
        }
    }
    /**
     * Start the tracking interval
     */
    startTrackingInterval() {
        this.trackingInterval = window.setInterval(() => {
            this.handleTrackingTick();
        }, this.currentTrackingInterval);
    }
    /**
     * Handle tracking interval tick
     */
    handleTrackingTick() {
        if (!this.currentSession)
            return;
        const now = Date.now();
        // Periodic save to prevent data loss
        if (now - this.lastSaveTime > this.SAVE_INTERVAL) {
            this.saveProgressiveData();
            this.lastSaveTime = now;
        }
        // Log current state
        const { total, active, inactive } = this.getCurrentDurationBreakdown();
        console.log(`EnhancedTimeTracker: ${this.currentSession.domain} - Total: ${Math.round(total / 1000)}s, Active: ${Math.round(active / 1000)}s`);
    }
    /**
     * Close current activity segment
     */
    closeCurrentActivitySegment(endTime) {
        if (!this.currentSession || this.currentSession.activitySegments.length === 0)
            return;
        const currentSegment = this.currentSession.activitySegments[this.currentSession.activitySegments.length - 1];
        currentSegment.endTime = endTime;
    }
    /**
     * Start new activity segment
     */
    startNewActivitySegment(isActive, startTime) {
        if (!this.currentSession)
            return;
        this.currentSession.activitySegments.push({
            startTime,
            endTime: startTime,
            isActive
        });
    }
    /**
     * Calculate total active and inactive time
     */
    calculateActivityTotals(currentTime) {
        if (!this.currentSession)
            return { activeTime: 0, inactiveTime: 0 };
        const now = currentTime || Date.now();
        let activeTime = 0;
        let inactiveTime = 0;
        for (const segment of this.currentSession.activitySegments) {
            const segmentEnd = segment.endTime || now;
            const segmentDuration = segmentEnd - segment.startTime;
            if (segment.isActive) {
                activeTime += segmentDuration;
            }
            else {
                inactiveTime += segmentDuration;
            }
        }
        return { activeTime, inactiveTime };
    }
    /**
     * Save enhanced time entry with activity breakdown
     */
    async saveEnhancedTimeEntry(entry) {
        try {
            const today = new Date().toISOString().split('T')[0];
            const storageKey = `timetrack_daily_${today}`;
            const result = await chrome.storage.local.get(storageKey);
            const dailyData = result[storageKey] || {
                date: today,
                totalTime: 0,
                activeTime: 0,
                inactiveTime: 0,
                domains: {},
                entries: []
            };
            // Add new entry
            dailyData.entries.push(entry);
            dailyData.totalTime += entry.duration;
            dailyData.activeTime += entry.activeTime;
            dailyData.inactiveTime += entry.inactiveTime;
            // Update domain totals
            if (!dailyData.domains[entry.domain]) {
                dailyData.domains[entry.domain] = {
                    totalTime: 0,
                    activeTime: 0,
                    inactiveTime: 0
                };
            }
            dailyData.domains[entry.domain].totalTime += entry.duration;
            dailyData.domains[entry.domain].activeTime += entry.activeTime;
            dailyData.domains[entry.domain].inactiveTime += entry.inactiveTime;
            await chrome.storage.local.set({ [storageKey]: dailyData });
            console.log(`EnhancedTimeTracker: Saved enhanced entry for ${entry.domain}`);
        }
        catch (error) {
            console.error('Error saving enhanced time entry:', error);
            throw error;
        }
    }
    /**
     * Save progressive data to prevent loss
     */
    async saveProgressiveData() {
        if (!this.currentSession)
            return;
        try {
            // Save current state without stopping tracking
            const now = Date.now();
            const { activeTime, inactiveTime } = this.calculateActivityTotals(now);
            const progressEntry = {
                domain: this.currentSession.domain,
                url: this.currentSession.url,
                startTime: this.currentSession.startTime,
                endTime: now,
                duration: now - this.currentSession.startTime,
                isActive: this.currentSession.isActive,
                activeTime,
                inactiveTime
            };
            // Save as temporary entry (will be replaced when session ends)
            await chrome.storage.local.set({
                'current_tracking_progress': progressEntry
            });
            console.log('EnhancedTimeTracker: Saved progressive data');
        }
        catch (error) {
            console.error('Error saving progressive data:', error);
        }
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
     * Cleanup resources
     */
    cleanup() {
        this.stopAdaptiveTracking();
    }
}
// Export singleton instance
export const enhancedTimeTracker = new EnhancedTimeTracker();
//# sourceMappingURL=enhanced-time-tracker.js.map