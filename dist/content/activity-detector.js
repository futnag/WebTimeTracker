"use strict";
// Content script for activity detection
// Detects user activity (mouse, keyboard, scroll) and communicates with Service Worker
class ActivityDetector {
    constructor() {
        this.inactivityTimer = null;
        this.heartbeatInterval = null;
        this.isTracking = false;
        this.HEARTBEAT_INTERVAL = 5000; // 5 seconds
        this.INACTIVITY_THRESHOLD = 30000; // 30 seconds
        this.activityState = {
            isActive: true,
            lastActivityTime: Date.now(),
            inactivityThreshold: this.INACTIVITY_THRESHOLD
        };
        this.init();
    }
    init() {
        this.setupEventListeners();
        this.setupMessageListener();
        this.startHeartbeat();
        console.log('ActivityDetector: Initialized on', window.location.hostname);
    }
    setupEventListeners() {
        // Mouse events
        document.addEventListener('mousemove', this.handleActivity.bind(this), { passive: true });
        document.addEventListener('mousedown', this.handleActivity.bind(this), { passive: true });
        document.addEventListener('mouseup', this.handleActivity.bind(this), { passive: true });
        document.addEventListener('click', this.handleActivity.bind(this), { passive: true });
        // Keyboard events
        document.addEventListener('keydown', this.handleActivity.bind(this), { passive: true });
        document.addEventListener('keyup', this.handleActivity.bind(this), { passive: true });
        // Scroll events
        document.addEventListener('scroll', this.handleActivity.bind(this), { passive: true });
        window.addEventListener('scroll', this.handleActivity.bind(this), { passive: true });
        // Focus events
        window.addEventListener('focus', this.handleWindowFocus.bind(this));
        window.addEventListener('blur', this.handleWindowBlur.bind(this));
        // Page visibility events
        document.addEventListener('visibilitychange', this.handleVisibilityChange.bind(this));
        // Touch events for mobile compatibility
        document.addEventListener('touchstart', this.handleActivity.bind(this), { passive: true });
        document.addEventListener('touchmove', this.handleActivity.bind(this), { passive: true });
        document.addEventListener('touchend', this.handleActivity.bind(this), { passive: true });
    }
    setupMessageListener() {
        // Listen for messages from Service Worker
        chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
            switch (message.type) {
                case 'START_TRACKING':
                    this.startTracking(message);
                    sendResponse({ success: true });
                    break;
                case 'STOP_TRACKING':
                    this.stopTracking();
                    sendResponse({ success: true });
                    break;
                case 'GET_ACTIVITY_STATE':
                    sendResponse({
                        success: true,
                        activityState: this.activityState,
                        isTracking: this.isTracking
                    });
                    break;
                default:
                    sendResponse({ success: false, error: 'Unknown message type' });
            }
            return true; // Keep message channel open
        });
    }
    handleActivity() {
        const now = Date.now();
        const wasActive = this.activityState.isActive;
        this.activityState.lastActivityTime = now;
        if (!this.activityState.isActive) {
            this.activityState.isActive = true;
            this.notifyActivityChange(true);
            console.log('ActivityDetector: User became active');
        }
        // Reset inactivity timer
        this.resetInactivityTimer();
    }
    handleWindowFocus() {
        console.log('ActivityDetector: Window gained focus');
        this.handleActivity();
    }
    handleWindowBlur() {
        console.log('ActivityDetector: Window lost focus');
        this.setInactive();
    }
    handleVisibilityChange() {
        if (document.hidden) {
            console.log('ActivityDetector: Page became hidden');
            this.setInactive();
        }
        else {
            console.log('ActivityDetector: Page became visible');
            this.handleActivity();
        }
    }
    setInactive() {
        if (this.activityState.isActive) {
            this.activityState.isActive = false;
            this.notifyActivityChange(false);
            console.log('ActivityDetector: User became inactive');
        }
    }
    resetInactivityTimer() {
        if (this.inactivityTimer) {
            clearTimeout(this.inactivityTimer);
        }
        this.inactivityTimer = window.setTimeout(() => {
            this.setInactive();
        }, this.INACTIVITY_THRESHOLD);
    }
    notifyActivityChange(isActive) {
        if (!this.isTracking)
            return;
        // Send activity update to Service Worker
        chrome.runtime.sendMessage({
            type: 'ACTIVITY_UPDATE',
            isActive: isActive,
            timestamp: Date.now(),
            domain: window.location.hostname
        }).catch(error => {
            console.error('ActivityDetector: Failed to send activity update:', error);
        });
    }
    startTracking(message) {
        this.isTracking = true;
        console.log(`ActivityDetector: Started tracking for ${message.domain}`);
        // Send initial activity state
        this.notifyActivityChange(this.activityState.isActive);
    }
    stopTracking() {
        this.isTracking = false;
        console.log('ActivityDetector: Stopped tracking');
    }
    startHeartbeat() {
        this.heartbeatInterval = window.setInterval(() => {
            this.sendHeartbeat();
        }, this.HEARTBEAT_INTERVAL);
    }
    sendHeartbeat() {
        if (!this.isTracking)
            return;
        const now = Date.now();
        const timeSinceActivity = now - this.activityState.lastActivityTime;
        // Check if we should be inactive due to timeout
        if (this.activityState.isActive && timeSinceActivity > this.INACTIVITY_THRESHOLD) {
            this.setInactive();
        }
        // Send heartbeat with current state
        chrome.runtime.sendMessage({
            type: 'ACTIVITY_HEARTBEAT',
            isActive: this.activityState.isActive,
            lastActivityTime: this.activityState.lastActivityTime,
            timeSinceActivity: timeSinceActivity,
            domain: window.location.hostname,
            url: window.location.href
        }).catch(error => {
            // Service Worker might be inactive, that's okay
            console.log('ActivityDetector: Heartbeat failed (Service Worker inactive)');
        });
    }
    getActivityState() {
        return { ...this.activityState };
    }
    isCurrentlyTracking() {
        return this.isTracking;
    }
    cleanup() {
        if (this.inactivityTimer) {
            clearTimeout(this.inactivityTimer);
            this.inactivityTimer = null;
        }
        if (this.heartbeatInterval) {
            clearInterval(this.heartbeatInterval);
            this.heartbeatInterval = null;
        }
        console.log('ActivityDetector: Cleaned up');
    }
}
// Initialize ActivityDetector when script loads
const activityDetector = new ActivityDetector();
// Cleanup on page unload
window.addEventListener('beforeunload', () => {
    activityDetector.cleanup();
});
// Make ActivityDetector available for debugging
if (typeof window !== 'undefined') {
    window.activityDetector = activityDetector;
}
//# sourceMappingURL=activity-detector.js.map