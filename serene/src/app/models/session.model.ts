// =============================================================================
// Serene — Data Models
// =============================================================================

/**
 * Possible states for the meditation timer.
 * idle → running → paused → running
 *                ↘ completed
 */
export type TimerState = 'idle' | 'preparing' | 'running' | 'paused' | 'completed';

/**
 * Available ambient sounds (procedurally generated).
 */
export type AmbientSound = 'silence' | 'brown-noise' | 'white-noise' | 'rain' | 'ocean';

/**
 * Combined status emitted by TimerService on every tick.
 */
export interface TimerStatus {
  remainingSeconds: number;
  totalSeconds: number;
  /** Progress ratio: 1 = full, 0 = elapsed */
  progress: number;
  state: TimerState;
  minutes: number;
  seconds: number;
  isInfinite?: boolean;
  elapsedSeconds?: number;
}

/**
 * A completed (or interrupted) meditation session.
 */
export interface Session {
  id: string;
  /** ISO 8601 date string */
  startTime: string;
  /** ISO 8601 date string */
  endTime: string;
  /** Duration in seconds */
  duration: number;
  completed: boolean;
  /** Name of the ambient sound used */
  sound: string;
}

/**
 * User preferences persisted in local storage.
 */
export interface Settings {
  /** Default timer duration in minutes */
  defaultDuration: number;
  /** Default ambient sound */
  defaultSound: AmbientSound;
  /** Interval bell in minutes (0 = disabled) */
  intervalMinutes: number;
  /** Theme preference */
  theme: 'light' | 'dark';
  /** Startup countdown delay in seconds */
  startDelay: number;
}
