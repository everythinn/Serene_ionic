import { Injectable } from '@angular/core';

/**
 * Async wrapper around localStorage.
 * Methods are async by anticipation: if storage migrates to
 * @capacitor/preferences the interface stays identical.
 */
@Injectable({ providedIn: 'root' })
export class StorageService {
  async get<T>(key: string): Promise<T | null> {
    const val = localStorage.getItem(key);
    return val ? JSON.parse(val) : null;
  }

  async set(key: string, value: unknown): Promise<void> {
    localStorage.setItem(key, JSON.stringify(value));
  }

  async remove(key: string): Promise<void> {
    localStorage.removeItem(key);
  }
}
