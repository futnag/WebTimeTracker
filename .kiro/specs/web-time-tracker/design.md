# Design Document - Chrome Web Time Tracker Extension

## Overview

This document outlines the enhanced technical design for a Chrome extension that implements high-precision browsing time tracking with robust privacy protection and advanced limit enforcement. Based on comprehensive improvement directives, this design prioritizes reliability, security, and user privacy while maintaining excellent performance. The extension follows Manifest V3 specifications and implements a hardened Service Worker architecture with persistent lifecycle management, precision activity detection, and comprehensive data protection mechanisms.

## Architecture

### Enhanced High-Level Architecture

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           Chrome Browser (Enhanced)                         │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐    ┌─────────────┐    ┌───────────────────────────────────┐ │
│  │   Popup     │    │   Options   │    │    Hardened Service Worker       │ │
│  │   (UI)      │◄──►│   (UI)      │◄──►│   + Persistent Lifecycle Mgmt    │ │
│  └─────────────┘    └─────────────┘    │   + Emergency Data Save           │ │
│                                        │   + 30s Heartbeat Monitor         │ │
│  ┌─────────────────────────────────────┴───────────────────────────────────┐ │
│  │                    Content Scripts (Activity Detection)                 │ │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────────┐ │ │
│  │  │ Page Visibility │  │ User Activity   │  │  Privacy Protector      │ │ │
│  │  │ API Monitor     │  │ Detector        │  │  (URL Sanitization)     │ │ │
│  │  └─────────────────┘  └─────────────────┘  └─────────────────────────┘ │ │
│  └─────────────────────────────────────────────────────────────────────────┘ │
│                                                   │                          │
│  ┌─────────────────────────────────────────────────▼──────────────────────┐  │
│  │                Enhanced Storage Layer (Encrypted + Compressed)         │  │
│  │  ┌─────────────────┐    ┌─────────────────┐    ┌─────────────────────┐ │  │
│  │  │ chrome.storage  │    │ Data Migration  │    │  Privacy Protected  │ │  │
│  │  │ .local (10MB)   │    │ System          │    │  Sync Storage       │ │  │
│  │  │ + Auto Cleanup  │    │ + Versioning    │    │  (102KB, Phase 3)   │ │  │
│  │  └─────────────────┘    └─────────────────┘    └─────────────────────┘ │  │
│  └─────────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────────┐  │
│  │                    Enhanced Limit Enforcement System                    │  │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────────┐ │  │
│  │  │ Tab Blocking    │  │ Escalation      │  │ Evasion Detection       │ │  │
│  │  │ System          │  │ Manager         │  │ & Prevention            │ │  │
│  │  └─────────────────┘  └─────────────────┘  └─────────────────────────┘ │  │
│  └─────────────────────────────────────────────────────────────────────────┘  │
│                                                                              │
│  ┌─────────────────────────────────────────────────────────────────────────┐  │
│  │                      Security & Performance Layer                       │  │
│  │  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────────────┐ │  │
│  │  │ CSP Protection  │  │ Memory Monitor  │  │ Battery Optimization    │ │  │
│  │  │ + XSS Shield    │  │ + Adaptive      │  │ + Efficient Tracking    │ │  │
│  │  │                 │  │   Intervals     │  │                         │ │  │
│  │  └─────────────────┘  └─────────────────┘  └─────────────────────────┘ │  │
│  └─────────────────────────────────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────────────────────────────┘
```

### Component Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                     Application Layer                           │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │   Popup     │  │   Options   │  │    Service Worker       │  │
│  │ Controller  │  │ Controller  │  │      Controller         │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
├─────────────────────────────────────────────────────────────────┤
│                      Service Layer                              │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │ TimeTracker │  │ LimitManager│  │    StatisticsService    │  │
│  │   Service   │  │   Service   │  │                         │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
├─────────────────────────────────────────────────────────────────┤
│                    Data Access Layer                            │
├─────────────────────────────────────────────────────────────────┤
│  ┌─────────────┐  ┌─────────────┐  ┌─────────────────────────┐  │
│  │ StorageManager│ │ErrorHandler │  │   PerformanceMonitor    │  │
│  └─────────────┘  └─────────────┘  └─────────────────────────┘  │
├─────────────────────────────────────────────────────────────────┤
│                      Chrome APIs                                │
├─────────────────────────────────────────────────────────────────┤
│  chrome.storage  │  chrome.tabs  │  chrome.alarms │ chrome.i18n │
└─────────────────────────────────────────────────────────────────┘
```

## Components and Interfaces

### Enhanced Core Services (Based on Improvement Directives)

#### 1. PrecisionTimeTracker Service (Enhanced)

**Purpose**: Implements high-precision time tracking with Page Visibility API and user activity detection to minimize battery consumption while maximizing accuracy.

**Key Responsibilities**:
- High-precision activity detection via Page Visibility API
- User activity monitoring (mouse, keyboard, scroll events)
- Automatic inactive time exclusion with configurable thresholds
- Adaptive tracking intervals (5s active, 30s inactive)
- Background tab tracking suspension

**Enhanced Interface**:
```typescript
interface IPrecisionTimeTracker extends ITimeTracker {
  // Enhanced precision tracking methods
  setupActivityDetection(): void;
  excludeInactiveTime(threshold: number): void;
  handleTabVisibilityChange(): void;
  
  // Adaptive tracking
  adjustTrackingInterval(isActive: boolean): void;
  getActivityStatus(): ActivityStatus;
  
  // Battery optimization
  optimizeForBattery(): Promise<void>;
  getBatteryImpact(): Promise<BatteryMetrics>;
}

interface ActivityStatus {
  isActive: boolean;
  lastActivity: number;
  inactiveThreshold: number;
  trackingInterval: number;
}
```

#### 2. StorageManager Service

**Purpose**: Handles all data persistence operations with chrome.storage APIs.

**Key Responsibilities**:
- Manage data serialization/deserialization
- Implement storage quota monitoring
- Handle data migration and cleanup
- Provide data validation

**Interface**:
```typescript
interface IStorageManager {
  saveUsageData(date: string, domain: string, timeData: TimeData): Promise<void>;
  loadUsageData(date: string): Promise<UsageData>;
  saveSettings(settings: SettingsData): Promise<void>;
  loadSettings(): Promise<SettingsData>;
  cleanOldData(retentionDays: number): Promise<number>;
  getStorageUsage(): Promise<StorageUsage>;
}
```

#### 3. LimitManager Service

**Purpose**: Manages domain-specific time limits and notifications.

**Key Responsibilities**:
- Monitor time limits in real-time
- Trigger progressive warnings (80%, 90%, 100%)
- Handle emergency override functionality
- Manage daily limit resets

**Interface**:
```typescript
interface ILimitManager {
  checkLimits(domain: string, currentTime: number): Promise<LimitStatus>;
  updateProgress(domain: string, additionalTime: number): Promise<void>;
  triggerWarning(domain: string, percentage: number): Promise<void>;
  resetDailyLimits(): Promise<void>;
  handleEmergencyOverride(domain: string): Promise<boolean>;
}
```

#### 4. StatisticsService

**Purpose**: Generates usage statistics and reports.

**Key Responsibilities**:
- Calculate daily/weekly/monthly statistics
- Generate export data (CSV/JSON)
- Create visualization data for charts
- Manage data aggregation

**Interface**:
```typescript
interface IStatisticsService {
  getDailyStats(date: string): Promise<DailyStats>;
  getWeeklyStats(startDate: string): Promise<WeeklyStats>;
  exportData(format: 'csv' | 'json', dateRange: DateRange): Promise<string>;
  getVisualizationData(type: 'pie' | 'bar' | 'timeline'): Promise<ChartData>;
}
```

#### 5. RobustServiceWorkerManager (New)

**Purpose**: Manages Service Worker persistence and lifecycle with enhanced reliability mechanisms.

**Key Responsibilities**:
- Establish persistent bidirectional communication channels
- 30-second heartbeat monitoring with automatic recovery
- Emergency data saving before Service Worker termination
- State synchronization between tabs and Service Worker
- Redundancy mechanisms to prevent data loss

**Interface**:
```typescript
interface IRobustServiceWorkerManager {
  // Persistent connection management
  establishPersistentConnection(): Promise<void>;
  maintainHeartbeat(): Promise<void>;
  
  // State management
  restoreTrackingState(): Promise<void>;
  syncStateAcrossTabs(): Promise<void>;
  
  // Emergency handling
  emergencyDataSave(): Promise<void>;
  detectServiceWorkerTermination(): Promise<boolean>;
  
  // Recovery mechanisms
  autoRecover(): Promise<RecoveryResult>;
  validateDataIntegrity(): Promise<IntegrityReport>;
}
```

#### 6. PrivacyProtectedTracker (New)

**Purpose**: Implements comprehensive privacy protection with URL sanitization and sensitive domain management.

**Key Responsibilities**:
- URL sanitization to remove personal information and tokens
- Path generalization (/user/123 → /user/*)
- Sensitive domain automatic exclusion
- Data compression and archival
- Privacy-compliant data handling

**Interface**:
```typescript
interface IPrivacyProtectedTracker {
  // URL sanitization
  sanitizeTrackingData(url: string): string;
  generalizeUrlPath(path: string): string;
  
  // Sensitive domain management
  isSensitiveDomain(domain: string): boolean;
  updateSensitiveDomainList(): Promise<void>;
  
  // Data optimization
  compressHistoricalData(olderThanDays: number): Promise<void>;
  archiveOldData(): Promise<ArchiveResult>;
  
  // Privacy compliance
  anonymizeData(data: any): any;
  validatePrivacyCompliance(): Promise<ComplianceReport>;
}
```

#### 7. EnforcedLimitManager (New)

**Purpose**: Implements advanced limit enforcement with tab blocking and evasion detection.

**Key Responsibilities**:
- Tab blocking functionality for limit violations
- Progressive escalation system (visual → audio → physical blocking)
- Emergency override with password protection
- Evasion attempt detection and countermeasures
- Comprehensive limit violation logging

**Interface**:
```typescript
interface IEnforcedLimitManager extends ILimitManager {
  // Enhanced enforcement
  blockExcessiveTabs(domain: string): Promise<void>;
  escalateWarnings(domain: string, level: number): Promise<void>;
  
  // Override management
  validateEmergencyOverride(password: string): Promise<boolean>;
  logOverrideUsage(domain: string, reason: string): Promise<void>;
  
  // Evasion detection
  detectEvasionAttempts(): Promise<EvasionReport>;
  implementCountermeasures(evasionType: EvasionType): Promise<void>;
  
  // Advanced monitoring
  trackLimitViolationPatterns(): Promise<ViolationPattern[]>;
  generateLimitReport(): Promise<LimitReport>;
}
```

#### 8. DataMigrationSystem (New)

**Purpose**: Handles automatic data migration and versioning for seamless updates.

**Key Responsibilities**:
- Automatic schema migration between versions
- Complete data backup before migrations
- Migration validation and rollback capabilities
- Version compatibility checking
- Safe recovery from migration failures

**Interface**:
```typescript
interface IDataMigrationSystem {
  // Migration management
  migrateSchema(fromVersion: string, toVersion: string): Promise<MigrationResult>;
  validateMigration(): Promise<ValidationResult>;
  
  // Backup and recovery
  createBackup(): Promise<string>;
  restoreFromBackup(backupId: string): Promise<void>;
  
  // Version management
  getCurrentSchemaVersion(): Promise<string>;
  isCompatibleVersion(version: string): boolean;
  
  // Safety mechanisms
  rollbackMigration(): Promise<void>;
  emergencyRecovery(): Promise<RecoveryResult>;
}
```

### Data Access Layer

#### StorageManager Implementation

**Storage Strategy**:
- **Local Storage**: Detailed daily data, settings, session state
- **Sync Storage**: Daily aggregated statistics (Phase 3)
- **Memory Cache**: Current session data for performance

**Data Partitioning**:
```typescript
// Storage key patterns
const STORAGE_KEYS = {
  DAILY_USAGE: 'timetrack_daily_{YYYY-MM-DD}',
  DAILY_STATS: 'timetrack_stats_{YYYY-MM-DD}',
  SETTINGS: 'timetrack_settings_main',
  SESSION: 'timetrack_session_current',
  LIMITS_TODAY: 'timetrack_limits_today',
  INDEX: 'timetrack_index_main',
  ERRORS: 'timetrack_errors_log',
  SCHEMA_VERSION: 'timetrack_schema_version'
};
```

#### ErrorHandler Implementation

**Error Categories**:
1. **Storage Errors**: Quota exceeded, permission denied, corruption
2. **Permission Errors**: API access denied, notification blocked
3. **Generic Errors**: Network issues, unexpected failures

**Recovery Strategies**:
```typescript
class ErrorHandler {
  async handleStorageError(error: Error, operation: string): Promise<void> {
    // Implement exponential backoff retry
    // Log error with context
    // Fallback to alternative storage if needed
  }
  
  async handlePermissionError(permission: string): Promise<void> {
    // Switch to alternative methods
    // Update UI to reflect limited functionality
    // Guide user to grant permissions
  }
}
```

## Data Models

### Core Data Structures

#### 1. Usage Data Model

```typescript
interface UsageData {
  [domain: string]: {
    _total: number;           // Total seconds for domain
    [path: string]: number;   // Seconds per URL path
  };
  _metadata: {
    version: string;
    created: number;          // Unix timestamp
    size: number;            // Approximate size in bytes
  };
}

// Example:
{
  "youtube.com": {
    "_total": 3600,
    "/watch": 2400,
    "/": 1200
  },
  "github.com": {
    "_total": 1800,
    "/": 900,
    "/repo": 900
  },
  "_metadata": {
    "version": "1.0",
    "created": 1705276800000,
    "size": 245
  }
}
```

#### 2. Session Data Model

```typescript
interface SessionData {
  tabId: number;
  domain: string;
  path: string;
  startTime: number;        // Unix timestamp (ms)
  lastUpdate: number;       // Unix timestamp (ms)
  accumulated: number;      // Seconds accumulated in this session
}
```

#### 3. Settings Data Model

```typescript
interface SettingsData {
  schemaVersion: string;
  mode: 'privacy' | 'sync';
  excludedDomains: string[];
  thresholdMinutes: number;
  retentionDays: number;
  domainLimits: {
    [domain: string]: {
      daily: number;          // Seconds
      weekend: number;        // Seconds  
      enabled: boolean;
    };
  };
  defaultLimit: number;       // Seconds
  warningLevels: number[];    // Percentages [80, 90, 100]
  emergencyOverride: {
    enabled: boolean;
    passwordHash: string | null;
  };
}
```

#### 4. Statistics Data Model

```typescript
interface DailyStats {
  date: string;              // YYYY-MM-DD
  totalTime: number;         // Total seconds
  topDomains: Array<{
    domain: string;
    time: number;
    percentage: number;
  }>;
  limitViolations: number;
  sessionsCount: number;
}

interface WeeklyStats {
  startDate: string;
  endDate: string;
  dailyBreakdown: DailyStats[];
  weeklyTotals: {
    totalTime: number;
    averageDaily: number;
    topDomains: Array<{
      domain: string;
      time: number;
    }>;
  };
}
```

### Data Validation Rules

```typescript
class DataValidator {
  validateUsageData(data: UsageData): boolean {
    // Check required fields
    if (!data._metadata || typeof data._metadata.version !== 'string') {
      throw new ValidationError('Missing metadata');
    }
    
    // Validate domain entries
    for (const [domain, domainData] of Object.entries(data)) {
      if (domain === '_metadata') continue;
      
      if (!domainData._total || typeof domainData._total !== 'number') {
        throw new ValidationError(`Invalid total for domain: ${domain}`);
      }
      
      if (domainData._total < 0 || domainData._total > 86400) {
        throw new ValidationError(`Invalid time range for domain: ${domain}`);
      }
    }
    
    return true;
  }
  
  validateStorageSize(key: string, data: any): boolean {
    const serialized = JSON.stringify(data);
    const maxSize = 300 * 1024; // 300KB limit
    
    if (serialized.length > maxSize) {
      throw new ValidationError(`Data too large for key ${key}: ${serialized.length} bytes`);
    }
    
    return true;
  }
}
```

## Error Handling

### Error Classification and Recovery

#### 1. Storage Errors

**Common Scenarios**:
- chrome.storage.local quota exceeded (10MB)
- chrome.storage.sync quota exceeded (102KB)
- Permission denied
- Data corruption

**Recovery Strategy**:
```typescript
class StorageErrorHandler {
  async handleQuotaExceeded(storageType: 'local' | 'sync'): Promise<void> {
    if (storageType === 'local') {
      // Clean old data automatically
      await this.cleanOldData(7); // Keep only 7 days
      
      // Notify user
      await this.showNotification('Storage cleaned automatically');
    } else {
      // Switch to privacy mode
      await this.switchToPrivacyMode();
      await this.showNotification('Switched to local-only mode');
    }
  }
  
  async handleCorruption(key: string): Promise<void> {
    // Move corrupted data to quarantine
    const corruptedKey = `timetrack_corrupted_${Date.now()}`;
    const data = await chrome.storage.local.get(key);
    
    await chrome.storage.local.set({[corruptedKey]: data[key]});
    await chrome.storage.local.remove(key);
    
    // Log error for debugging
    await this.logError('ERROR', `Data corruption detected: ${key}`, {
      originalKey: key,
      quarantineKey: corruptedKey
    });
  }
}
```

#### 2. Permission Errors

**Fallback Mechanisms**:
```typescript
class PermissionErrorHandler {
  async handleNotificationPermissionDenied(): Promise<void> {
    // Switch to visual indicators
    await chrome.action.setBadgeBackgroundColor({color: '#ff0000'});
    await chrome.action.setBadgeText({text: '!'});
    
    // Update settings to reflect limitation
    const settings = await this.storageManager.loadSettings();
    settings.notificationFallback = true;
    await this.storageManager.saveSettings(settings);
  }
  
  async handleStoragePermissionDenied(): Promise<void> {
    // Switch to read-only mode
    this.readOnlyMode = true;
    
    // Show user guidance
    await this.showPermissionGuidance('storage');
    
    // Retry permission every 30 seconds
    setTimeout(() => this.retryStorageAccess(), 30000);
  }
}
```

#### 3. Service Worker Lifecycle Management

**Persistence Strategy**:
```typescript
class ServiceWorkerManager {
  async setupHeartbeat(): Promise<void> {
    // Create persistent alarm for Service Worker revival
    await chrome.alarms.create('timetrack_heartbeat', {
      delayInMinutes: 1,
      periodInMinutes: 1
    });
  }
  
  async handleHeartbeat(): Promise<void> {
    // Check if tracking is active
    const session = await this.storageManager.getCurrentSession();
    
    if (session) {
      const now = Date.now();
      const timeSinceUpdate = now - session.lastUpdate;
      
      if (timeSinceUpdate > 5 * 60 * 1000) { // 5 minutes
        // Session expired, clean up
        await this.storageManager.clearSession();
      } else {
        // Resume tracking
        await this.timeTracker.resumeFromSession(session);
      }
    }
  }
}
```

## Testing Strategy

### Unit Testing Approach

**Test Coverage Goals**: 30-40% (realistic for Chrome extensions)

**Mock Strategy**:
```typescript
// Jest setup for Chrome extension testing
beforeEach(() => {
  global.chrome = {
    storage: {
      local: {
        get: jest.fn().mockImplementation((keys) => {
          if (typeof keys === 'string') {
            return Promise.resolve({[keys]: mockData[keys] || null});
          }
          return Promise.resolve(mockData);
        }),
        set: jest.fn().mockResolvedValue(),
        remove: jest.fn().mockResolvedValue(),
        getBytesInUse: jest.fn().mockResolvedValue(1024)
      }
    },
    tabs: {
      query: jest.fn().mockResolvedValue([{
        id: 1,
        url: 'https://example.com',
        active: true
      }]),
      onActivated: {
        addListener: jest.fn()
      },
      onUpdated: {
        addListener: jest.fn()
      }
    },
    alarms: {
      create: jest.fn().mockResolvedValue(),
      onAlarm: {
        addListener: jest.fn()
      }
    }
  };
});
```

**Test Categories**:
1. **Service Layer Tests**: TimeTracker, LimitManager, StatisticsService
2. **Data Layer Tests**: StorageManager, ErrorHandler
3. **Integration Tests**: Service Worker lifecycle, tab switching
4. **UI Tests**: Popup and options page interactions

### Manual Testing Procedures

**Critical Test Scenarios**:

1. **Basic Tracking Test**:
   ```
   1. Load extension in Chrome
   2. Visit website for 30+ seconds
   3. Open popup - verify time is recorded
   4. Switch tabs - verify previous tab stops, new tab starts
   5. Close browser - verify data persists
   ```

2. **Service Worker Revival Test**:
   ```
   1. Start tracking on a website
   2. Wait 6+ minutes (Service Worker should stop)
   3. Switch tabs or interact with extension
   4. Verify tracking resumes correctly
   5. Check data integrity
   ```

3. **Limit Enforcement Test**:
   ```
   1. Set 1-minute limit for a domain
   2. Browse that domain for 50 seconds
   3. Verify 80% warning appears
   4. Continue to 90% and 100%
   5. Verify progressive warnings work
   ```

4. **Error Recovery Test**:
   ```
   1. Fill storage to near capacity
   2. Verify automatic cleanup triggers
   3. Disable/enable extension
   4. Verify data recovery works
   5. Test with corrupted data
   ```

## Performance Considerations

### Memory Management

**Memory Budget**: 2MB maximum for Service Worker

**Optimization Strategies**:
```typescript
class PerformanceOptimizer {
  private memoryCache = new Map<string, any>();
  private readonly MAX_CACHE_SIZE = 50;
  
  async optimizeMemoryUsage(): Promise<void> {
    // Check memory usage
    const usage = await this.getMemoryUsage();
    
    if (usage.isHighLoad) {
      // Clear non-essential caches
      this.memoryCache.clear();
      
      // Reduce tracking frequency
      this.trackingInterval = 10000; // 10 seconds instead of 5
      
      // Defer non-critical operations
      this.deferNonCriticalTasks();
    }
  }
  
  async getMemoryUsage(): Promise<MemoryUsage> {
    const tabs = await chrome.tabs.query({});
    const storageUsage = await chrome.storage.local.getBytesInUse();
    
    return {
      tabCount: tabs.length,
      storageUsage: storageUsage,
      isHighLoad: tabs.length > 50 || storageUsage > 2 * 1024 * 1024
    };
  }
}
```

### Storage Optimization

**Data Compression Strategy**:
```typescript
class DataCompressor {
  compressUsageData(data: UsageData): CompressedUsageData {
    // Remove paths with < 30 seconds
    const compressed = {};
    
    for (const [domain, domainData] of Object.entries(data)) {
      if (domain === '_metadata') {
        compressed[domain] = domainData;
        continue;
      }
      
      const filteredPaths = {};
      let total = 0;
      
      for (const [path, time] of Object.entries(domainData)) {
        if (path === '_total') continue;
        if (time >= 30) { // Only keep paths with 30+ seconds
          filteredPaths[path] = time;
          total += time;
        }
      }
      
      if (total > 0) {
        compressed[domain] = {
          _total: total,
          ...filteredPaths
        };
      }
    }
    
    return compressed;
  }
}
```

### Tracking Accuracy vs Performance

**Adaptive Tracking Intervals**:
```typescript
class AdaptiveTracker {
  private baseInterval = 5000; // 5 seconds
  private currentInterval = 5000;
  
  async adjustTrackingInterval(): Promise<void> {
    const performance = await this.performanceMonitor.getSystemLoad();
    
    if (performance.isHighLoad) {
      this.currentInterval = Math.min(this.currentInterval * 1.5, 30000); // Max 30s
    } else if (performance.isLowLoad) {
      this.currentInterval = Math.max(this.currentInterval * 0.8, this.baseInterval); // Min 5s
    }
    
    // Update tracking timer
    this.restartTrackingTimer();
  }
}
```

This design provides a robust, scalable foundation for the Chrome extension while maintaining compatibility with Manifest V3 requirements and ensuring reliable performance across different usage scenarios.