import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TimerStatus } from '../../models/session.model';

/**
 * TimerCircleComponent — SVG circular progress indicator.
 *
 * Circumference = 2 × π × r = 2 × π × 90 ≈ 565.48
 * stroke-dashoffset shifts the progress ring.
 */
@Component({
  selector: 'app-timer-circle',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="timer-circle-wrapper">
      <svg viewBox="0 0 200 200" class="timer-svg">
        <!-- Track (background ring) -->
        <circle cx="100" cy="100" r="90" class="track" />
        <!-- Progress ring -->
        <circle
          cx="100" cy="100" r="90"
          class="progress"
          [style.strokeDashoffset]="565.48 * (1 - (status.progress || 1))"
        />
        <!-- Time display -->
        <text x="100" y="95" class="value" text-anchor="middle" dominant-baseline="central">
          {{ status.state === 'preparing' ? status.remainingSeconds : (pad(status.minutes) + ':' + pad(status.seconds)) }}
        </text>
        <!-- Hint text -->
        <text x="100" y="120" class="hint" text-anchor="middle" dominant-baseline="central">
          {{ hint }}
        </text>
      </svg>
    </div>
  `,
  styles: [`
    .timer-circle-wrapper {
      display: flex;
      justify-content: center;
      align-items: center;
      padding: var(--timer-circle-padding, var(--space-6, 24px));
    }

    .timer-svg {
      width: var(--timer-circle-size, 260px);
      height: var(--timer-circle-size, 260px);
      filter: drop-shadow(0 4px 20px rgba(0, 0, 0, 0.08));
    }

    .track {
      fill: none;
      stroke: var(--color-border-light, #e1e1e1);
      stroke-width: 6;
      opacity: 0.4;
    }

    .progress {
      fill: none;
      stroke: var(--color-text-primary-light, #111111);
      stroke-width: 6;
      stroke-linecap: round;
      stroke-dasharray: 565.48;
      transform: rotate(-90deg);
      transform-origin: center;
      transition: stroke-dashoffset 0.4s var(--ease-smooth, cubic-bezier(0.2, 0, 0.4, 1));
    }

    .value {
      font-family: var(--font-mono, 'JetBrains Mono', monospace);
      font-size: 42px;
      font-weight: 500;
      fill: var(--color-text-primary-light, #111111);
      letter-spacing: 2px;
    }

    .hint {
      font-family: var(--font-sans, 'Inter', sans-serif);
      font-size: 12px;
      font-weight: 400;
      fill: var(--color-text-tertiary-light, #777777);
      text-transform: uppercase;
      letter-spacing: 1.5px;
    }
  `],
})
export class TimerCircleComponent {
  @Input() status: TimerStatus = {
    remainingSeconds: 0,
    totalSeconds: 0,
    progress: 1,
    state: 'idle',
    minutes: 0,
    seconds: 0,
  };

  @Input() hint = '';

  pad(n: number): string {
    return n.toString().padStart(2, '0');
  }
}
