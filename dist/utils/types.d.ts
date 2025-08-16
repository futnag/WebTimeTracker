export interface TimeEntry {
    domain: string;
    url: string;
    startTime: number;
    endTime: number;
    duration: number;
    isActive: boolean;
}
export interface DailyUsage {
    date: string;
    totalTime: number;
    domains: Record<string, number>;
    entries: TimeEntry[];
}
export interface Settings {
    privacyMode: 'full' | 'domain-only' | 'disabled';
    excludedDomains: string[];
    domainLimits: Record<string, number>;
    language: 'en' | 'ja';
}
export interface TabState {
    tabId: number;
    url: string;
    domain: string;
    startTime: number;
    isActive: boolean;
}
export interface CurrentState {
    currentTab: TabState | null;
    lastUpdate: number;
}
export declare const STORAGE_KEYS: {
    readonly CURRENT_STATE: "current_state";
    readonly SETTINGS: "settings";
    readonly DAILY_PREFIX: "timetrack_daily_";
};
export declare function getDailyStorageKey(date?: Date): string;
//# sourceMappingURL=types.d.ts.map