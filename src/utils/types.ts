// Shared type definitions for the extension

export interface TimeEntry {
  domain: string;
  url: string;
  startTime: number;
  endTime: number;
  duration: number;
  isActive: boolean;
}

export interface DailyUsage {
  date: string; // YYYY-MM-DD format
  totalTime: number;
  domains: Record<string, number>;
  entries: TimeEntry[];
}

export interface Settings {
  privacyMode: 'full' | 'domain-only' | 'disabled';
  excludedDomains: string[];
  domainLimits: Record<string, number>; // domain -> minutes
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

// Storage keys used throughout the extension
export const STORAGE_KEYS = {
  CURRENT_STATE: 'current_state',
  SETTINGS: 'settings',
  DAILY_PREFIX: 'timetrack_daily_'
} as const;

// Helper function to get daily storage key
export function getDailyStorageKey(date?: Date): string {
  const targetDate = date || new Date();
  const dateStr = targetDate.toISOString().split('T')[0]; // YYYY-MM-DD
  return `${STORAGE_KEYS.DAILY_PREFIX}${dateStr}`;
}