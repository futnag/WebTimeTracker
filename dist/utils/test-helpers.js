// Test helpers and utilities for manual testing
// This file provides utilities to test the TimeTracker and StorageManager functionality
export class TestHelpers {
    /**
     * Test TimeTracker basic functionality
     */
    static async testTimeTracker() {
        console.log('=== Testing TimeTracker ===');
        try {
            // Note: TimeTracker requires DOM environment, so this is mainly for reference
            console.log('TimeTracker tests should be run in content script context');
            console.log('Basic functionality includes:');
            console.log('- startTracking(url)');
            console.log('- stopTracking()');
            console.log('- pauseTracking() / resumeTracking()');
            console.log('- getCurrentSession()');
            console.log('- getCurrentDuration()');
        }
        catch (error) {
            console.error('TimeTracker test error:', error);
        }
    }
    /**
     * Test StorageManager functionality
     */
    static async testStorageManager() {
        console.log('=== Testing StorageManager ===');
        try {
            // Import StorageManager (this would work in Service Worker context)
            const { storageManager } = await import('./storage-manager.js');
            // Test 1: Save and load settings
            console.log('Test 1: Settings save/load');
            const testSettings = {
                privacyMode: 'domain-only',
                excludedDomains: ['example.com'],
                domainLimits: { 'test.com': 3600000 }, // 1 hour in ms
                language: 'en'
            };
            await storageManager.saveSettings(testSettings);
            const loadedSettings = await storageManager.loadSettings();
            console.log('Settings saved and loaded:', loadedSettings);
            // Test 2: Add time entry
            console.log('Test 2: Add time entry');
            const testEntry = {
                domain: 'test.com',
                url: 'https://test.com/page',
                startTime: Date.now() - 60000, // 1 minute ago
                endTime: Date.now(),
                duration: 60000, // 1 minute
                isActive: true
            };
            await storageManager.addTimeEntry(testEntry);
            console.log('Time entry added:', testEntry);
            // Test 3: Get today's usage
            console.log('Test 3: Get today\'s usage');
            const todayUsage = await storageManager.getTodayUsage();
            console.log('Today\'s usage:', todayUsage);
            // Test 4: Storage info
            console.log('Test 4: Storage info');
            const storageInfo = await storageManager.getStorageInfo();
            console.log('Storage info:', storageInfo);
            console.log('=== StorageManager tests completed ===');
        }
        catch (error) {
            console.error('StorageManager test error:', error);
        }
    }
    /**
     * Test Service Worker message communication
     */
    static async testServiceWorkerCommunication() {
        console.log('=== Testing Service Worker Communication ===');
        try {
            // Test getting current session
            const response = await chrome.runtime.sendMessage({
                type: 'GET_CURRENT_SESSION'
            });
            console.log('Current session response:', response);
            // Test activity update
            const activityResponse = await chrome.runtime.sendMessage({
                type: 'ACTIVITY_UPDATE',
                isActive: true
            });
            console.log('Activity update response:', activityResponse);
        }
        catch (error) {
            console.error('Service Worker communication test error:', error);
        }
    }
    /**
     * Generate test data for development
     */
    static async generateTestData() {
        console.log('=== Generating Test Data ===');
        try {
            const { storageManager } = await import('./storage-manager.js');
            const testDomains = ['github.com', 'stackoverflow.com', 'google.com', 'youtube.com'];
            const now = Date.now();
            // Generate entries for the last 3 days
            for (let day = 0; day < 3; day++) {
                const dayStart = now - (day * 24 * 60 * 60 * 1000);
                for (let i = 0; i < testDomains.length; i++) {
                    const domain = testDomains[i];
                    const duration = Math.random() * 3600000; // Random duration up to 1 hour
                    const entry = {
                        domain,
                        url: `https://${domain}/test-page`,
                        startTime: dayStart + (i * 1800000), // Spread entries throughout the day
                        endTime: dayStart + (i * 1800000) + duration,
                        duration,
                        isActive: Math.random() > 0.3 // 70% chance of being active
                    };
                    await storageManager.addTimeEntry(entry);
                }
            }
            console.log('Test data generated for last 3 days');
        }
        catch (error) {
            console.error('Test data generation error:', error);
        }
    }
    /**
     * Clear all test data
     */
    static async clearTestData() {
        console.log('=== Clearing Test Data ===');
        try {
            // Get all keys and remove timetrack data
            const allData = await chrome.storage.local.get(null);
            const keysToRemove = Object.keys(allData).filter(key => key.startsWith('timetrack_daily_'));
            if (keysToRemove.length > 0) {
                await chrome.storage.local.remove(keysToRemove);
                console.log(`Removed ${keysToRemove.length} test data entries`);
            }
            else {
                console.log('No test data to remove');
            }
        }
        catch (error) {
            console.error('Clear test data error:', error);
        }
    }
}
// Make TestHelpers available globally for console testing
if (typeof globalThis !== 'undefined') {
    globalThis.TestHelpers = TestHelpers;
}
//# sourceMappingURL=test-helpers.js.map