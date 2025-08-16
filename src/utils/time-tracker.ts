// TimeTracker Service - Core time tracking functionality
// Handles start/stop/pause functionality and session management

interface TimeEntry {
  domain: string;
  url: string;
  startTime: number;
  endTime: number;
  duration: number;
  isActive: boolean;
}

interface TrackingSession {
  domain: string;
  url: string;
  startTime: number;
  isActive: boolean;
  lastActivityTime: number;
}

interface DailyUsage {
  date: string;
  totalTime: number;
  domains: Record<string, number>;
  entries: TimeEntry[];
}

export class TimeTracker {
  private currentSession: TrackingSession | null = null;
  private trackingInterval: number | null = null;
  private readonly TRACKING_INTERVAL = 5000; // 5 seconds
  private readonly VISIBILITY_CHECK_INTERVAL = 1000; // 1 second for visibility checks
  private visibilityInterval: number | null = null;
  private isPageVisible = true;
  private lastVisibilityChange = Date.now();

  constructor() {
    this.setupVisibilityDetection();
  }

  /**
   * Start tracking time for a specific URL
   */
  public async startTracking(url: string): Promise<void> {
    try {
      // Stop any existing tracking
      if (this.currentSession) {
        await this.stopTracking();
      }

      const domain = this.extractDomain(url);
      const now = Date.now();

      this.currentSession = {
        domain,
        url,
        startTime: now,
        isActive: this.isPageVisible,
        lastActivityTime: now
      };

      // Start the tracking interval
      this.startTrackingInterval();

      console.log(`TimeTracker: Started tracking ${domain}`);
    } catch (error) {
      console.error('Error starting tracking:', error);
    }
  }

  /**
   * Stop tracking and save the current session
   */
  public async stopTracking(): Promise<void> {
    try {
      if (!this.currentSession) {
        return;
      }

      const now = Date.now();
      const totalDuration = now - this.currentSession.startTime;

      // Only save sessions longer than 1 second
      if (totalDuration > 1000) {
        const timeEntry: TimeEntry = {
          domain: this.currentSession.domain,
          url: this.currentSession.url,
          startTime: this.currentSession.startTime,
          endTime: now,
          duration: totalDuration,
          isActive: this.currentSession.isActive
        };

        await this.saveTimeEntry(timeEntry);
        console.log(`TimeTracker: Stopped tracking ${this.currentSession.domain}, Duration: ${Math.round(totalDuration / 1000)}s`);
      }

      // Clean up
      this.stopTrackingInterval();
      this.currentSession = null;
    } catch (error) {
      console.error('Error stopping tracking:', error);
    }
  }

  /**
   * Pause tracking (when page becomes inactive)
   */
  public pauseTracking(): void {
    if (this.currentSession) {
      this.currentSession.isActive = false;
      console.log(`TimeTracker: Paused tracking for ${this.currentSession.domain}`);
    }
  }

  /**
   * Resume tracking (when page becomes active again)
   */
  public resumeTracking(): void {
    if (this.currentSession) {
      this.currentSession.isActive = true;
      this.currentSession.lastActivityTime = Date.now();
      console.log(`TimeTracker: Resumed tracking for ${this.currentSession.domain}`);
    }
  }

  /**
   * Get current tracking session info
   */
  public getCurrentSession(): TrackingSession | null {
    return this.currentSession;
  }

  /**
   * Check if currently tracking
   */
  public isTracking(): boolean {
    return this.currentSession !== null;
  }

  /**
   * Get current session duration
   */
  public getCurrentDuration(): number {
    if (!this.currentSession) {
      return 0;
    }
    return Date.now() - this.currentSession.startTime;
  }

  /**
   * Setup Page Visibility API detection
   */
  private setupVisibilityDetection(): void {
    // Check if we're in a browser environment
    if (typeof document !== 'undefined') {
      document.addEventListener('visibilitychange', () => {
        const now = Date.now();
        this.lastVisibilityChange = now;
        
        if (document.hidden) {
          this.isPageVisible = false;
          this.pauseTracking();
        } else {
          this.isPageVisible = true;
          this.resumeTracking();
        }
      });

      // Start visibility monitoring interval
      this.visibilityInterval = window.setInterval(() => {
        this.checkVisibilityState();
      }, this.VISIBILITY_CHECK_INTERVAL);
    }
  }

  /**
   * Check current visibility state and update tracking accordingly
   */
  private checkVisibilityState(): void {
    if (typeof document !== 'undefined') {
      const isCurrentlyVisible = !document.hidden;
      
      if (isCurrentlyVisible !== this.isPageVisible) {
        this.isPageVisible = isCurrentlyVisible;
        
        if (isCurrentlyVisible) {
          this.resumeTracking();
        } else {
          this.pauseTracking();
        }
      }
    }
  }

  /**
   * Start the main tracking interval
   */
  private startTrackingInterval(): void {
    if (this.trackingInterval) {
      clearInterval(this.trackingInterval);
    }

    this.trackingInterval = window.setInterval(() => {
      this.updateTrackingState();
    }, this.TRACKING_INTERVAL);
  }

  /**
   * Stop the main tracking interval
   */
  private stopTrackingInterval(): void {
    if (this.trackingInterval) {
      clearInterval(this.trackingInterval);
      this.trackingInterval = null;
    }
  }

  /**
   * Update tracking state during interval checks
   */
  private updateTrackingState(): void {
    if (!this.currentSession) {
      return;
    }

    const now = Date.now();
    
    // Update last activity time if page is visible and active
    if (this.isPageVisible && this.currentSession.isActive) {
      this.currentSession.lastActivityTime = now;
    }

    // Log current state for debugging
    const duration = Math.round((now - this.currentSession.startTime) / 1000);
    console.log(`TimeTracker: ${this.currentSession.domain} - ${duration}s (${this.currentSession.isActive ? 'active' : 'inactive'})`);
  }

  /**
   * Extract domain from URL
   */
  private extractDomain(url: string): string {
    try {
      const urlObj = new URL(url);
      return urlObj.hostname;
    } catch {
      return 'unknown';
    }
  }

  /**
   * Save time entry to storage
   */
  private async saveTimeEntry(entry: TimeEntry): Promise<void> {
    try {
      const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
      const storageKey = `timetrack_daily_${today}`;
      
      // Get existing data for today
      const result = await chrome.storage.local.get(storageKey);
      const dailyData: DailyUsage = result[storageKey] || {
        date: today,
        totalTime: 0,
        domains: {},
        entries: []
      };

      // Add new entry
      dailyData.entries.push(entry);
      dailyData.totalTime += entry.duration;
      
      // Update domain totals
      if (dailyData.domains[entry.domain]) {
        dailyData.domains[entry.domain] += entry.duration;
      } else {
        dailyData.domains[entry.domain] = entry.duration;
      }

      // Save back to storage
      await chrome.storage.local.set({ [storageKey]: dailyData });
      
      console.log(`TimeTracker: Saved entry for ${entry.domain} (${Math.round(entry.duration / 1000)}s)`);
    } catch (error) {
      console.error('Error saving time entry:', error);
      throw error;
    }
  }

  /**
   * Cleanup resources
   */
  public cleanup(): void {
    this.stopTrackingInterval();
    
    if (this.visibilityInterval) {
      clearInterval(this.visibilityInterval);
      this.visibilityInterval = null;
    }
  }
}

// Export singleton instance for use across the extension
export const timeTracker = new TimeTracker();