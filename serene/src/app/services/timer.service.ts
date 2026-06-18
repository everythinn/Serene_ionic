import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable, Subscription, interval, combineLatest } from 'rxjs';
import { map, takeWhile } from 'rxjs/operators';
import { TimerState, TimerStatus } from '../models/session.model';

/**
 * TimerService — manages the meditation countdown.
 *
 * State machine:
 *   idle → running → paused → running
 *                  ↘ completed
 */
@Injectable({ providedIn: 'root' })
export class TimerService {
  /** Selected duration in minutes (0 = infinite) */
  readonly duration$ = new BehaviorSubject<number>(10);

  /** Remaining seconds (or elapsed seconds if infinite) */
  readonly remaining$ = new BehaviorSubject<number>(0);

  /** Current state */
  readonly state$ = new BehaviorSubject<TimerState>('idle');

  /** Start delay in seconds (0 = disabled) */
  readonly startDelay$ = new BehaviorSubject<number>(0);

  /** Interval gong in minutes (0 = disabled) */
  readonly intervalMinutes$ = new BehaviorSubject<number>(0);

  /** Combined status observable */
  readonly status$: Observable<TimerStatus> = combineLatest([
    this.remaining$,
    this.state$,
  ]).pipe(
    map(() => this.getStatus()),
  );

  private tickSubscription: Subscription | null = null;

  /** Convenience getter for duration */
  get duration(): number {
    return this.duration$.value;
  }

  /** Change duration (only when idle) */
  setDuration(minutes: number): void {
    if (this.state$.value === 'idle') {
      this.duration$.next(minutes);
    }
  }

  /** Convenience getter for start delay */
  get startDelay(): number {
    return this.startDelay$.value;
  }

  /** Change start delay (only when idle) */
  setStartDelay(seconds: number): void {
    if (this.state$.value === 'idle') {
      this.startDelay$.next(seconds);
    }
  }

  /** Convenience getter for interval minutes */
  get intervalMinutes(): number {
    return this.intervalMinutes$.value;
  }

  /** Change interval minutes (only when idle) */
  setIntervalMinutes(mins: number): void {
    if (this.state$.value === 'idle') {
      this.intervalMinutes$.next(mins);
    }
  }

  /** Start the countdown / timer */
  start(): void {
    if (this.state$.value !== 'idle') return;

    const delay = this.startDelay$.value;
    if (delay > 0) {
      this.state$.next('preparing');
      this.remaining$.next(delay);
    } else {
      this.state$.next('running');
      const total = this.duration$.value * 60;
      this.remaining$.next(total);
    }
    this.startTicking();
  }

  /** Pause the countdown */
  pause(): void {
    if (this.state$.value === 'running') {
      this.state$.next('paused');
      this.stopTicking();
    }
  }

  /** Resume after pause */
  resume(): void {
    if (this.state$.value === 'paused') {
      this.state$.next('running');
      this.startTicking();
    }
  }

  /** Complete the session manually */
  complete(): void {
    this.stopTicking();
    this.state$.next('completed');
  }

  /** Stop and reset */
  stop(): void {
    this.stopTicking();
    this.state$.next('idle');
    this.remaining$.next(0);
  }

  // ---------------------------------------------------------------------------
  // Private
  // ---------------------------------------------------------------------------

  private startTicking(): void {
    this.stopTicking();
    this.tickSubscription = interval(1000).subscribe(() => {
      const currentState = this.state$.value;

      if (currentState === 'preparing') {
        const next = this.remaining$.value - 1;
        if (next <= 0) {
          this.state$.next('running');
          const isInfinite = this.duration$.value === 0;
          if (isInfinite) {
            this.remaining$.next(0);
          } else {
            this.remaining$.next(this.duration$.value * 60);
          }
          this.startTicking();
        } else {
          this.remaining$.next(next);
        }
      } else if (currentState === 'running') {
        const isInfinite = this.duration$.value === 0;
        if (isInfinite) {
          const next = this.remaining$.value + 1;
          this.remaining$.next(next);
        } else {
          const next = this.remaining$.value - 1;
          if (next <= 0) {
            this.remaining$.next(0);
            this.state$.next('completed');
            this.stopTicking();
          } else {
            this.remaining$.next(next);
          }
        }
      }
    });
  }

  private stopTicking(): void {
    this.tickSubscription?.unsubscribe();
    this.tickSubscription = null;
  }

  private getStatus(): TimerStatus {
    const state = this.state$.value;
    const durationMin = this.duration$.value;
    const isInfinite = durationMin === 0;

    if (state === 'preparing') {
      const remaining = Math.max(0, this.remaining$.value);
      const delay = this.startDelay$.value;
      return {
        remainingSeconds: remaining,
        totalSeconds: delay,
        progress: delay > 0 ? remaining / delay : 0,
        state,
        minutes: 0,
        seconds: remaining,
        isInfinite,
        elapsedSeconds: 0,
      };
    }

    if (isInfinite) {
      const elapsed = this.remaining$.value;
      return {
        remainingSeconds: 0,
        totalSeconds: 0,
        progress: 1,
        state,
        minutes: Math.floor(elapsed / 60),
        seconds: elapsed % 60,
        isInfinite: true,
        elapsedSeconds: elapsed,
      };
    } else {
      const total = durationMin * 60;
      const remaining = Math.max(0, this.remaining$.value);
      return {
        remainingSeconds: remaining,
        totalSeconds: total,
        progress: total > 0 ? remaining / total : 0,
        state,
        minutes: Math.floor(remaining / 60),
        seconds: remaining % 60,
        isInfinite: false,
        elapsedSeconds: total - remaining,
      };
    }
  }
}
