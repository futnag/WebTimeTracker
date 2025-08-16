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
interface CurrentSession {
    success: boolean;
    session: {
        domain: string;
        url: string;
        startTime: number;
        isActive: boolean;
    } | null;
    duration: number;
}
declare class PopupManager {
    private updateInterval;
    private readonly UPDATE_INTERVAL;
    constructor();
    private init;
    private loadAndDisplayStats;
    private getCurrentSession;
    private displayStats;
    private formatDuration;
    private setupEventListeners;
    private startRealTimeUpdates;
    private showError;
    cleanup(): void;
}
//# sourceMappingURL=popup.d.ts.map