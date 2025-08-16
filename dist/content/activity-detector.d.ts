interface ActivityState {
    isActive: boolean;
    lastActivityTime: number;
    inactivityThreshold: number;
}
declare class ActivityDetector {
    private activityState;
    private inactivityTimer;
    private heartbeatInterval;
    private isTracking;
    private readonly HEARTBEAT_INTERVAL;
    private readonly INACTIVITY_THRESHOLD;
    constructor();
    private init;
    private setupEventListeners;
    private setupMessageListener;
    private handleActivity;
    private handleWindowFocus;
    private handleWindowBlur;
    private handleVisibilityChange;
    private setInactive;
    private resetInactivityTimer;
    private notifyActivityChange;
    private startTracking;
    private stopTracking;
    private startHeartbeat;
    private sendHeartbeat;
    getActivityState(): ActivityState;
    isCurrentlyTracking(): boolean;
    cleanup(): void;
}
declare const activityDetector: ActivityDetector;
//# sourceMappingURL=activity-detector.d.ts.map