"use strict";
// Options page implementation
// Basic settings interface for privacy mode and excluded domains
class OptionsManager {
    constructor() {
        this.settings = null;
        this.init();
    }
    async init() {
        try {
            await this.loadSettings();
            this.setupUI();
            this.setupEventListeners();
        }
        catch (error) {
            console.error('Error initializing options:', error);
            this.showError('Failed to load settings');
        }
    }
    async loadSettings() {
        try {
            const result = await chrome.storage.local.get('settings');
            this.settings = result.settings || {
                privacyMode: 'domain-only',
                excludedDomains: [],
                domainLimits: {},
                language: 'en'
            };
        }
        catch (error) {
            console.error('Error loading settings:', error);
            throw error;
        }
    }
    async saveSettings() {
        try {
            if (!this.settings)
                return;
            await chrome.storage.local.set({ settings: this.settings });
            this.showSuccess('Settings saved successfully!');
        }
        catch (error) {
            console.error('Error saving settings:', error);
            this.showError('Failed to save settings');
        }
    }
    setupUI() {
        const settingsContainer = document.getElementById('settings');
        if (!settingsContainer || !this.settings)
            return;
        const html = `
      <div class="settings-section">
        <h2>Privacy Settings</h2>
        <div class="setting-group">
          <label for="privacy-mode">Privacy Mode:</label>
          <select id="privacy-mode" class="form-control">
            <option value="full" ${this.settings.privacyMode === 'full' ? 'selected' : ''}>
              Full Privacy (No URL tracking)
            </option>
            <option value="domain-only" ${this.settings.privacyMode === 'domain-only' ? 'selected' : ''}>
              Domain Only (Recommended)
            </option>
            <option value="disabled" ${this.settings.privacyMode === 'disabled' ? 'selected' : ''}>
              Disabled (Full URL tracking)
            </option>
          </select>
          <div class="help-text">
            Controls how much information is stored about your browsing.
          </div>
        </div>
      </div>

      <div class="settings-section">
        <h2>Excluded Domains</h2>
        <div class="setting-group">
          <label for="excluded-domains">Domains to exclude from tracking:</label>
          <div class="excluded-domains-list" id="excluded-domains-list">
            ${this.settings.excludedDomains.map(domain => `
              <div class="domain-item">
                <span class="domain-name">${domain}</span>
                <button class="remove-domain" data-domain="${domain}">Remove</button>
              </div>
            `).join('')}
          </div>
          <div class="add-domain-form">
            <input type="text" id="new-domain" placeholder="example.com" class="form-control">
            <button id="add-domain" class="btn btn-primary">Add Domain</button>
          </div>
          <div class="help-text">
            These domains will not be tracked at all.
          </div>
        </div>
      </div>

      <div class="settings-section">
        <h2>Domain Limits</h2>
        <div class="setting-group">
          <label>Set daily time limits for specific domains:</label>
          <div class="domain-limits-list" id="domain-limits-list">
            ${Object.entries(this.settings.domainLimits).map(([domain, minutes]) => `
              <div class="limit-item">
                <span class="limit-domain">${domain}</span>
                <span class="limit-time">${minutes} minutes</span>
                <button class="remove-limit" data-domain="${domain}">Remove</button>
              </div>
            `).join('')}
          </div>
          <div class="add-limit-form">
            <input type="text" id="new-limit-domain" placeholder="example.com" class="form-control limit-domain-input">
            <input type="number" id="new-limit-minutes" placeholder="60" min="1" max="1440" class="form-control limit-time-input">
            <span class="input-label">minutes</span>
            <button id="add-limit" class="btn btn-primary">Add Limit</button>
          </div>
          <div class="help-text">
            Set daily time limits in minutes. You'll receive warnings at 80%, 90%, and 100% of your limit.
          </div>
        </div>
      </div>

      <div class="settings-section">
        <h2>Language</h2>
        <div class="setting-group">
          <label for="language">Interface Language:</label>
          <select id="language" class="form-control">
            <option value="en" ${this.settings.language === 'en' ? 'selected' : ''}>English</option>
            <option value="ja" ${this.settings.language === 'ja' ? 'selected' : ''}>日本語</option>
          </select>
        </div>
      </div>

      <div class="actions">
        <button id="save-settings" class="btn btn-primary">Save Settings</button>
        <button id="reset-settings" class="btn btn-secondary">Reset to Defaults</button>
      </div>

      <div id="message" class="message"></div>
    `;
        settingsContainer.innerHTML = html;
    }
    setupEventListeners() {
        // Privacy mode change
        document.getElementById('privacy-mode')?.addEventListener('change', (event) => {
            const target = event.target;
            if (this.settings) {
                this.settings.privacyMode = target.value;
            }
        });
        // Language change
        document.getElementById('language')?.addEventListener('change', (event) => {
            const target = event.target;
            if (this.settings) {
                this.settings.language = target.value;
            }
        });
        // Add domain
        document.getElementById('add-domain')?.addEventListener('click', () => {
            this.addExcludedDomain();
        });
        // Add domain on Enter key
        document.getElementById('new-domain')?.addEventListener('keypress', (event) => {
            if (event.key === 'Enter') {
                this.addExcludedDomain();
            }
        });
        // Add limit
        document.getElementById('add-limit')?.addEventListener('click', () => {
            this.addDomainLimit();
        });
        // Add limit on Enter key
        document.getElementById('new-limit-domain')?.addEventListener('keypress', (event) => {
            if (event.key === 'Enter') {
                this.addDomainLimit();
            }
        });
        document.getElementById('new-limit-minutes')?.addEventListener('keypress', (event) => {
            if (event.key === 'Enter') {
                this.addDomainLimit();
            }
        });
        // Remove domain/limit (event delegation)
        document.addEventListener('click', (event) => {
            const target = event.target;
            if (target.classList.contains('remove-domain')) {
                const domain = target.getAttribute('data-domain');
                if (domain) {
                    this.removeExcludedDomain(domain);
                }
            }
            else if (target.classList.contains('remove-limit')) {
                const domain = target.getAttribute('data-domain');
                if (domain) {
                    this.removeDomainLimit(domain);
                }
            }
        });
        // Save settings
        document.getElementById('save-settings')?.addEventListener('click', () => {
            this.saveSettings();
        });
        // Reset settings
        document.getElementById('reset-settings')?.addEventListener('click', () => {
            this.resetSettings();
        });
    }
    addExcludedDomain() {
        const input = document.getElementById('new-domain');
        if (!input || !this.settings)
            return;
        const domain = input.value.trim().toLowerCase();
        if (!domain)
            return;
        // Validate domain format
        if (!this.isValidDomain(domain)) {
            this.showError('Please enter a valid domain (e.g., example.com)');
            return;
        }
        // Check if already exists
        if (this.settings.excludedDomains.includes(domain)) {
            this.showError('Domain is already in the excluded list');
            return;
        }
        // Add domain
        this.settings.excludedDomains.push(domain);
        input.value = '';
        // Refresh UI
        this.setupUI();
        this.showSuccess(`Added ${domain} to excluded domains`);
    }
    removeExcludedDomain(domain) {
        if (!this.settings)
            return;
        const index = this.settings.excludedDomains.indexOf(domain);
        if (index > -1) {
            this.settings.excludedDomains.splice(index, 1);
            this.setupUI();
            this.showSuccess(`Removed ${domain} from excluded domains`);
        }
    }
    isValidDomain(domain) {
        // Basic domain validation
        const domainRegex = /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]?\.?[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9]$/;
        return domainRegex.test(domain) && domain.includes('.');
    }
    addDomainLimit() {
        const domainInput = document.getElementById('new-limit-domain');
        const minutesInput = document.getElementById('new-limit-minutes');
        if (!domainInput || !minutesInput || !this.settings)
            return;
        const domain = domainInput.value.trim().toLowerCase();
        const minutes = parseInt(minutesInput.value.trim());
        if (!domain) {
            this.showError('Please enter a domain');
            return;
        }
        if (!this.isValidDomain(domain)) {
            this.showError('Please enter a valid domain (e.g., example.com)');
            return;
        }
        if (isNaN(minutes) || minutes < 1 || minutes > 1440) {
            this.showError('Please enter a valid time limit (1-1440 minutes)');
            return;
        }
        // Add or update domain limit
        this.settings.domainLimits[domain] = minutes;
        domainInput.value = '';
        minutesInput.value = '';
        // Refresh UI
        this.setupUI();
        this.showSuccess(`Set ${minutes}-minute daily limit for ${domain}`);
    }
    removeDomainLimit(domain) {
        if (!this.settings)
            return;
        if (this.settings.domainLimits[domain]) {
            delete this.settings.domainLimits[domain];
            this.setupUI();
            this.showSuccess(`Removed time limit for ${domain}`);
        }
    }
    async resetSettings() {
        if (confirm('Are you sure you want to reset all settings to defaults?')) {
            this.settings = {
                privacyMode: 'domain-only',
                excludedDomains: [],
                domainLimits: {},
                language: 'en'
            };
            await this.saveSettings();
            this.setupUI();
            this.showSuccess('Settings reset to defaults');
        }
    }
    showSuccess(message) {
        this.showMessage(message, 'success');
    }
    showError(message) {
        this.showMessage(message, 'error');
    }
    showMessage(message, type) {
        const messageEl = document.getElementById('message');
        if (!messageEl)
            return;
        messageEl.textContent = message;
        messageEl.className = `message ${type}`;
        // Clear message after 3 seconds
        setTimeout(() => {
            messageEl.textContent = '';
            messageEl.className = 'message';
        }, 3000);
    }
}
// Initialize options when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    new OptionsManager();
});
//# sourceMappingURL=options.js.map