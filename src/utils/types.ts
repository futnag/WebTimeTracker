// Shared type definitions for the extension
// This file will be populated as we implement various services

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