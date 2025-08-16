// Shared type definitions for the extension
// Storage keys used throughout the extension
export const STORAGE_KEYS = {
    CURRENT_STATE: 'current_state',
    SETTINGS: 'settings',
    DAILY_PREFIX: 'timetrack_daily_'
};
// Helper function to get daily storage key
export function getDailyStorageKey(date) {
    const targetDate = date || new Date();
    const dateStr = targetDate.toISOString().split('T')[0]; // YYYY-MM-DD
    return `${STORAGE_KEYS.DAILY_PREFIX}${dateStr}`;
}
//# sourceMappingURL=types.js.map