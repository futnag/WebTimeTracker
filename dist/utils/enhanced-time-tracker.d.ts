interface TrackingSession {
    domain: string;
    url: string;
    startTime: number;
    isActive: boolean;
    lastActivityTime: number;
    totalActiveTime: number;
    totalInactiveTime: number;
    activitySegments: ActivitySegment[];
}
interface ActivitySegment {
    startTime: number;
    endTime: number;
    isActive: boolean;
}
export declare class EnhancedTimeTracker {
    private currentSession;
    private trackingInterval;
    private currentTrackingInterval;
    private readonly ACTIVE_INTERVAL;
    private readonly INACTIVE_INTERVAL;
    private lastSaveTime;
    private readonly SAVE_INTERVAL;
    constructor();
    /**
     * Start enhanced tracking with activity detection
     */
    startTracking(url: string): Promise<void>;
    /**
     * Stop tracking and save with activity breakdown
     */
    stopTracking(): Promise<void>;
    /**
     * Update activity state from content script
     */
    updateActivityState(isActive: boolean, timestamp: number): void;
    /**
     * Get current session with activity breakdown
     */
    getCurrentSession(): TrackingSession | null;
    /**
     * Get current duration breakdown
     */
    getCurrentDurationBreakdown(): {
        total: number;
        active: number;
        inactive: number;
    };
    /**
     * Setup message listener for activity updates
     */
    private setupMessageListener;
    /**
     * Start adaptive tracking with interval adjustment
     */
    private startAdaptiveTracking;
    /**
     * Stop adaptive tracking
     */
    private stopAdaptiveTracking;
    /**
     * Adjust tracking interval based on activity state
     */
    private adjustTrackingInterval;
    /**
     * Start the tracking interval
     */
    private startTrackingInterval;
    /**
     * Handle tracking interval tick
     */
    private handleTrackingTick;
    /**
     * Close current activity segment
     */
    private closeCurrentActivitySegment;
    /**
     * Start new activity segment
     */
    private startNewActivitySegment;
    /**
     * Calculate total active and inactive time
     */
    private calculateActivityTotals;
    /**
     * Save enhanced time entry with activity breakdown
     */
    private saveEnhancedTimeEntry;
    /**
     * Save progressive data to prevent loss
     */
    private saveProgressiveData;
    /**
     * Extract domain from URL
     */
    private extractDomain;
    /**
     * Cleanup resources
     */
    cleanup(): void;
}
export declare const enhancedTimeTracker: EnhancedTimeTracker;
export {};
//# sourceMappingURL=enhanced-time-tracker.d.ts.map