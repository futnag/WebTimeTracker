interface TrackingSession {
    domain: string;
    url: string;
    startTime: number;
    isActive: boolean;
    lastActivityTime: number;
}
export declare class TimeTracker {
    private currentSession;
    private trackingInterval;
    private readonly TRACKING_INTERVAL;
    private readonly VISIBILITY_CHECK_INTERVAL;
    private visibilityInterval;
    private isPageVisible;
    private lastVisibilityChange;
    constructor();
    /**
     * Start tracking time for a specific URL
     */
    startTracking(url: string): Promise<void>;
    /**
     * Stop tracking and save the current session
     */
    stopTracking(): Promise<void>;
    /**
     * Pause tracking (when page becomes inactive)
     */
    pauseTracking(): void;
    /**
     * Resume tracking (when page becomes active again)
     */
    resumeTracking(): void;
    /**
     * Get current tracking session info
     */
    getCurrentSession(): TrackingSession | null;
    /**
     * Check if currently tracking
     */
    isTracking(): boolean;
    /**
     * Get current session duration
     */
    getCurrentDuration(): number;
    /**
     * Setup Page Visibility API detection
     */
    private setupVisibilityDetection;
    /**
     * Check current visibility state and update tracking accordingly
     */
    private checkVisibilityState;
    /**
     * Start the main tracking interval
     */
    private startTrackingInterval;
    /**
     * Stop the main tracking interval
     */
    private stopTrackingInterval;
    /**
     * Update tracking state during interval checks
     */
    private updateTrackingState;
    /**
     * Extract domain from URL
     */
    private extractDomain;
    /**
     * Save time entry to storage
     */
    private saveTimeEntry;
    /**
     * Cleanup resources
     */
    cleanup(): void;
}
export declare const timeTracker: TimeTracker;
export {};
//# sourceMappingURL=time-tracker.d.ts.map