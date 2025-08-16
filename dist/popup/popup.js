"use strict";
// Popup interface implementation
// Displays current day's statistics and real-time tracking information
class PopupManager {
    constructor() {
        this.updateInterval = null;
        this.UPDATE_INTERVAL = 1000; // Update every second
        this.init();
    }
    async init() {
        try {
            await this.loadAndDisplayStats();
            this.startRealTimeUpdates();
            this.setupEventListeners();
        }
        catch (error) {
            console.error('Error initializing popup:', error);
            this.showError('Failed to load data');
        }
    }
    async loadAndDisplayStats() {
        try {
            // Get today's usage data
            const today = new Date().toISOString().split('T')[0];
            const storageKey = `timetrack_daily_${today}`;
            const result = await chrome.storage.local.get([storageKey, 'domain_limits']);
            const dailyData = result[storageKey] || {
                date: today,
                totalTime: 0,
                domains: {},
                entries: []
            };
            // Get domain limits
            const domainLimits = result['domain_limits'] || {};
            // Get current session info
            const currentSession = await this.getCurrentSession();
            // Display the data
            this.displayStats(dailyData, currentSession, domainLimits);
        }
        catch (error) {
            console.error('Error loading stats:', error);
            this.showError('Failed to load statistics');
        }
    }
    async getCurrentSession() {
        try {
            return new Promise((resolve) => {
                chrome.runtime.sendMessage({ type: 'GET_CURRENT_SESSION' }, (response) => {
                    resolve(response || { success: false, session: null, duration: 0 });
                });
            });
        }
        catch (error) {
            console.error('Error getting current session:', error);
            return { success: false, session: null, duration: 0 };
        }
    }
    displayStats(dailyData, currentSession, domainLimits = {}) {
        const statsContainer = document.getElementById('stats');
        if (!statsContainer)
            return;
        // Calculate total time including current session
        let totalTime = dailyData.totalTime;
        let currentDomain = '';
        let currentDuration = 0;
        if (currentSession.success && currentSession.session) {
            currentDomain = currentSession.session.domain;
            currentDuration = currentSession.duration;
            // Add current session time to total if it's active
            if (currentSession.session.isActive) {
                totalTime += currentDuration;
            }
        }
        // Get top 3 domains
        const domainEntries = Object.entries(dailyData.domains);
        // Add current session domain if it's not in today's data yet
        if (currentDomain && !dailyData.domains[currentDomain]) {
            domainEntries.push([currentDomain, currentDuration]);
        }
        else if (currentDomain && currentSession.session?.isActive) {
            // Update the domain time with current session
            const index = domainEntries.findIndex(([domain]) => domain === currentDomain);
            if (index >= 0) {
                domainEntries[index][1] += currentDuration;
            }
        }
        const topDomains = domainEntries
            .sort(([, a], [, b]) => b - a)
            .slice(0, 3);
        // Create HTML content
        const html = `
      <div class="header">
        <h2>Today's Usage</h2>
        <div class="total-time">
          <span class="label">Total Time:</span>
          <span class="time">${this.formatDuration(totalTime)}</span>
        </div>
      </div>

      ${currentSession.success && currentSession.session ? `
        <div class="current-session">
          <h3>Currently Tracking</h3>
          <div class="session-info">
            <div class="domain">${currentSession.session.domain}</div>
            <div class="duration">${this.formatDuration(currentDuration)}</div>
            <div class="status ${currentSession.session.isActive ? 'active' : 'inactive'}">
              ${currentSession.session.isActive ? '🟢 Active' : '🟡 Inactive'}
            </div>
            <div class="activity-note">
              ${currentSession.session.isActive
            ? 'User is actively using this page'
            : 'Page is open but user is inactive'}
            </div>
          </div>
        </div>
      ` : `
        <div class="current-session">
          <div class="no-tracking">No active tracking</div>
        </div>
      `}

      <div class="top-domains">
        <h3>Top Domains</h3>
        ${topDomains.length > 0 ? `
          <div class="domain-list">
            ${topDomains.map(([domain, time], index) => {
            const limitMinutes = domainLimits[domain];
            const limitMs = limitMinutes ? limitMinutes * 60 * 1000 : null;
            const percentage = limitMs ? Math.min(100, (time / limitMs) * 100) : 0;
            const isOverLimit = limitMs && time >= limitMs;
            return `
                <div class="domain-item ${isOverLimit ? 'over-limit' : ''}">
                  <span class="rank">${index + 1}.</span>
                  <span class="domain-name">${domain}</span>
                  <div class="domain-stats">
                    <span class="domain-time">${this.formatDuration(time)}</span>
                    ${limitMs ? `
                      <div class="limit-info">
                        <div class="limit-bar">
                          <div class="limit-progress" style="width: ${Math.min(100, percentage)}%"></div>
                        </div>
                        <span class="limit-text">${Math.round(percentage)}% of ${limitMinutes}m</span>
                      </div>
                    ` : ''}
                  </div>
                </div>
              `;
        }).join('')}
          </div>
        ` : `
          <div class="no-data">No data for today</div>
        `}
      </div>

      <div class="actions">
        <button id="refresh-btn" class="btn btn-primary">Refresh</button>
        <button id="settings-btn" class="btn btn-secondary">Settings</button>
      </div>
    `;
        statsContainer.innerHTML = html;
    }
    formatDuration(milliseconds) {
        const seconds = Math.floor(milliseconds / 1000);
        const minutes = Math.floor(seconds / 60);
        const hours = Math.floor(minutes / 60);
        if (hours > 0) {
            const remainingMinutes = minutes % 60;
            return `${hours}h ${remainingMinutes}m`;
        }
        else if (minutes > 0) {
            const remainingSeconds = seconds % 60;
            return `${minutes}m ${remainingSeconds}s`;
        }
        else {
            return `${seconds}s`;
        }
    }
    setupEventListeners() {
        // Refresh button
        document.addEventListener('click', async (event) => {
            const target = event.target;
            if (target.id === 'refresh-btn') {
                await this.loadAndDisplayStats();
            }
            else if (target.id === 'settings-btn') {
                // Open options page
                chrome.runtime.openOptionsPage();
            }
        });
    }
    startRealTimeUpdates() {
        this.updateInterval = window.setInterval(async () => {
            await this.loadAndDisplayStats();
        }, this.UPDATE_INTERVAL);
    }
    showError(message) {
        const statsContainer = document.getElementById('stats');
        if (statsContainer) {
            statsContainer.innerHTML = `
        <div class="error">
          <div class="error-icon">⚠️</div>
          <div class="error-message">${message}</div>
          <button id="retry-btn" class="btn btn-primary">Retry</button>
        </div>
      `;
            // Add retry functionality
            document.getElementById('retry-btn')?.addEventListener('click', () => {
                this.loadAndDisplayStats();
            });
        }
    }
    cleanup() {
        if (this.updateInterval) {
            clearInterval(this.updateInterval);
            this.updateInterval = null;
        }
    }
}
// Initialize popup when DOM is loaded
document.addEventListener('DOMContentLoaded', () => {
    const popupManager = new PopupManager();
    // Cleanup when popup is closed
    window.addEventListener('beforeunload', () => {
        popupManager.cleanup();
    });
});
//# sourceMappingURL=popup.js.map