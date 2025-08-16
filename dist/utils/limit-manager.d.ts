interface LimitStatus {
    domain: string;
    currentUsage: number;
    dailyLimit: number;
    percentageUsed: number;
    isOverLimit: boolean;
    timeRemaining: number;
    nextWarningThreshold?: number;
}
interface LimitWarning {
    domain: string;
    threshold: number;
    currentUsage: number;
    dailyLimit: number;
    timeRemaining: number;
    isOverLimit: boolean;
}
export declare class LimitManager {
    private readonly DEFAULT_WARNING_THRESHOLDS;
    private readonly STORAGE_KEY_LIMITS;
    private readonly STORAGE_KEY_WARNINGS;
    private warningsSentToday;
    constructor();
    /**
     * Set daily limit for a domain
     */
    setDomainLimit(domain: string, limitMinutes: number): Promise<void>;
    /**
     * Remove limit for a domain
     */
    removeDomainLimit(domain: string): Promise<void>;
    /**
     * Get all domain limits
     */
    getAllDomainLimits(): Promise<Record<string, number>>;
    /**
     * Get limit for a specific domain
     */
    getDomainLimit(domain: string): Promise<number | null>;
    /**
     * Check current limit status for a domain
     */
    checkLimitStatus(domain: string): Promise<LimitStatus | null>;
    /**
     * Check if domain is over its limit
     */
    isDomainOverLimit(domain: string): Promise<boolean>;
    /**
     * Monitor domain usage and trigger warnings
     */
    monitorDomainUsage(domain: string): Promise<LimitWarning | null>;
    /**
     * Reset daily limits (called at midnight)
     */
    resetDailyLimits(): Promise<void>;
    /**
     * Get current domain usage for today
     */
    private getCurrentDomainUsage;
    /**
     * Check if we should send a warning for the current usage percentage
     */
    private shouldSendWarning;
    /**
     * Get the next warning threshold that hasn't been reached yet
     */
    private getNextWarningThreshold;
    /**
     * Send limit warning notification
     */
    private sendLimitWarning;
    /**
     * Load today's warnings from storage
     */
    private loadTodaysWarnings;
    /**
     * Save today's warnings to storage
     */
    private saveTodaysWarnings;
    /**
     * Format duration in milliseconds to human readable string
     */
    private formatDuration;
    /**
     * Get all domains with limits and their current status
     */
    getAllLimitStatuses(): Promise<LimitStatus[]>;
    /**
     * Check if any domain is approaching or over its limit
     */
    checkAllLimits(): Promise<LimitWarning[]>;
}
export declare const limitManager: LimitManager;
export {};
//# sourceMappingURL=limit-manager.d.ts.map