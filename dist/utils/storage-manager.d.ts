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
interface Settings {
    privacyMode: 'full' | 'domain-only' | 'disabled';
    excludedDomains: string[];
    domainLimits: Record<string, number>;
    language: 'en' | 'ja';
}
export declare class StorageManager {
    private readonly MAX_RETRIES;
    private readonly RETRY_DELAY;
    /**
     * Save usage data for a specific date
     */
    saveUsageData(date: string, data: DailyUsage): Promise<void>;
    /**
     * Load usage data for a specific date
     */
    loadUsageData(date: string): Promise<DailyUsage | null>;
    /**
     * Get usage data for today
     */
    getTodayUsage(): Promise<DailyUsage>;
    /**
     * Add a time entry to today's data
     */
    addTimeEntry(entry: TimeEntry): Promise<void>;
    /**
     * Get usage data for a date range
     */
    getUsageRange(startDate: string, endDate: string): Promise<DailyUsage[]>;
    /**
     * Get total time for a domain across date range
     */
    getDomainTotal(domain: string, days?: number): Promise<number>;
    /**
     * Save settings
     */
    saveSettings(settings: Settings): Promise<void>;
    /**
     * Load settings
     */
    loadSettings(): Promise<Settings>;
    /**
     * Clean up old data (keep only last N days)
     */
    cleanupOldData(keepDays?: number): Promise<void>;
    /**
     * Get storage usage information
     */
    getStorageInfo(): Promise<{
        used: number;
        available: number;
        percentage: number;
    }>;
    /**
     * Export all data as JSON
     */
    exportData(): Promise<string>;
    /**
     * Get data with retry logic
     */
    private getWithRetry;
    /**
     * Set data with retry logic
     */
    private setWithRetry;
    /**
     * Delay helper for retry logic
     */
    private delay;
}
export declare const storageManager: StorageManager;
export {};
//# sourceMappingURL=storage-manager.d.ts.map