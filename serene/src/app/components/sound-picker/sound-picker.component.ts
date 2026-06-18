import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { IonIcon } from '@ionic/angular/standalone';
import { addIcons } from 'ionicons';
import {
  volumeMuteOutline,
  cloudOutline,
  waterOutline,
  rainyOutline,
  musicalNotesOutline,
} from 'ionicons/icons';
import { AmbientSound } from '../../models/session.model';

interface SoundOption {
  id: AmbientSound;
  label: string;
  icon: string;
}

/**
 * SoundPickerComponent — grid of clickable chips for ambient sounds.
 */
@Component({
  selector: 'app-sound-picker',
  standalone: true,
  imports: [CommonModule, IonIcon],
  template: `
    <div class="sound-grid">
      @for (s of sounds; track s.id) {
        <button
          class="sound-chip"
          [class.active]="s.id === active"
          (click)="select.emit(s.id)"
        >
          <ion-icon [name]="s.icon" />
          <span>{{ s.label }}</span>
        </button>
      }
    </div>
  `,
  styles: [`
    .sound-grid {
      display: flex;
      flex-wrap: wrap;
      gap: var(--space-2, 8px);
      padding: var(--space-2, 8px) 0;
      width: 100%;
    }

    .sound-chip {
      display: flex;
      align-items: center;
      gap: var(--space-2, 8px);
      padding: var(--space-2, 8px) var(--space-4, 16px);
      border: 1px solid var(--color-border-light, #e1e1e1);
      border-radius: 20px;
      background: transparent;
      color: var(--color-text-secondary-light, #444444);
      font-family: var(--font-sans, 'Inter', sans-serif);
      font-size: 13px;
      font-weight: 500;
      cursor: pointer;
      transition: all var(--duration-fast, 150ms) var(--ease-smooth, ease);
      outline: none;
      -webkit-tap-highlight-color: transparent;
    }

    .sound-chip:hover {
      border-color: var(--color-text-tertiary-light, #777777);
    }

    .sound-chip.active {
      background: var(--color-text-primary-light, #111111);
      color: var(--color-bg-light, #f6f6f6);
      border-color: var(--color-text-primary-light, #111111);
    }

    .sound-chip ion-icon {
      font-size: 16px;
    }
  `],
})
export class SoundPickerComponent {
  @Input() active: AmbientSound = 'silence';
  @Output() select = new EventEmitter<AmbientSound>();

  readonly sounds: SoundOption[] = [
    { id: 'silence', label: 'Silence', icon: 'volume-mute-outline' },
    { id: 'brown-noise', label: 'Bruit brun', icon: 'cloud-outline' },
    { id: 'white-noise', label: 'Bruit blanc', icon: 'musical-notes-outline' },
    { id: 'rain', label: 'Pluie', icon: 'rainy-outline' },
    { id: 'ocean', label: 'Océan', icon: 'water-outline' },
  ];

  constructor() {
    addIcons({
      'volume-mute-outline': volumeMuteOutline,
      'cloud-outline': cloudOutline,
      'water-outline': waterOutline,
      'rainy-outline': rainyOutline,
      'musical-notes-outline': musicalNotesOutline,
    });
  }
}
