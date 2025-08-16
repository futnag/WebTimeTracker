interface Settings {
    privacyMode: 'full' | 'domain-only' | 'disabled';
    excludedDomains: string[];
    domainLimits: Record<string, number>;
    language: 'en' | 'ja';
}
declare class OptionsManager {
    private settings;
    constructor();
    private init;
    private loadSettings;
    private saveSettings;
    private setupUI;
    private setupEventListeners;
    private addExcludedDomain;
    private removeExcludedDomain;
    private isValidDomain;
    private addDomainLimit;
    private removeDomainLimit;
    private resetSettings;
    private showSuccess;
    private showError;
    private showMessage;
}
//# sourceMappingURL=options.d.ts.map