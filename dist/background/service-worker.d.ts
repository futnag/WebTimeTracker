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
declare const STORAGE_KEYS: {
    readonly CURRENT_STATE: "current_state";
    readonly SETTINGS: "settings";
    readonly DAILY_PREFIX: "timetrack_daily_";
};
declare function getDailyStorageKey(date?: Date): string;
declare class SimpleLimitManager {
    private readonly STORAGE_KEY_LIMITS;
    private readonly STORAGE_KEY_WARNINGS;
    private readonly DEFAULT_WARNING_THRESHOLDS;
    private warningsSentToday;
    constructor();
    checkDomainLimit(domain: string): Promise<void>;
    private getDomainLimit;
    private getCurrentDomainUsage;
    private shouldSendWarning;
    private sendLimitWarning;
    private loadTodaysWarnings;
    private saveTodaysWarnings;
    resetDailyLimits(): Promise<void>;
}
declare class ServiceWorkerManager {
    private currentTab;
    private heartbeatAlarmName;
    private readonly HEARTBEAT_INTERVAL;
    private trackingStartTime;
    private limitManager;
    constructor();
    private setupEventListeners;
    private handleTabSwitch;
    private handleTabUpdate;
    private handleTabRemoved;
    private handleBrowserFocusLost;
    private handleBrowserFocusGained;
    private startTracking;
    private stopTracking;
    private extractDomain;
    private isTrackableUrl;
    private saveTimeEntry;
    private saveCurrentState;
    private restoreState;
    private setupHeartbeat;
    private handleMessage;
    private handleActivityUpdate;
    private handleActivityHeartbeat;
    private handleHeartbeat;
    private checkDomainLimits;
    private setupMidnightReset;
    private handleMidnightReset;
}
declare const serviceWorkerManager: ServiceWorkerManager;
//# sourceMappingURL=service-worker.d.ts.map