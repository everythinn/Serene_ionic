import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Settings } from '../models/session.model';
import { StorageService } from './storage.service';

const SETTINGS_KEY = 'serene_settings';

const DEFAULT_SETTINGS: Settings = {
  defaultDuration: 10,
  defaultSound: 'silence',
  intervalMinutes: 0,
  theme: 'dark',
  startDelay: 0,
};

/**
 * SettingsService — user preferences persisted in localStorage.
 */
@Injectable({ providedIn: 'root' })
export class SettingsService {
  private readonly settings$ = new BehaviorSubject<Settings>(DEFAULT_SETTINGS);

  /** Observable stream of current settings */
  readonly settings: Observable<Settings> = this.settings$.asObservable();

  constructor(private readonly storage: StorageService) {}

  /** Current snapshot */
  get snapshot(): Settings {
    return this.settings$.value;
  }

  /** Load settings from storage (call once at startup) */
  async load(): Promise<void> {
    const data = await this.storage.get<Settings>(SETTINGS_KEY);
    const merged = { ...DEFAULT_SETTINGS, ...data };
    this.settings$.next(merged);
    this.applyTheme(merged.theme);
  }

  /** Update one or more settings */
  async update(partial: Partial<Settings>): Promise<Settings> {
    const updated = { ...this.settings$.value, ...partial };
    this.settings$.next(updated);
    await this.storage.set(SETTINGS_KEY, updated);

    if (partial.theme !== undefined) {
      this.applyTheme(partial.theme);
    }

    return updated;
  }

  /** Apply dark / light class on <html> */
  private applyTheme(theme: 'light' | 'dark'): void {
    const html = document.documentElement;
    if (theme === 'dark') {
      html.classList.add('dark');
    } else {
      html.classList.remove('dark');
    }
  }
}
