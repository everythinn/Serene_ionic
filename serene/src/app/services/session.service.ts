import { Injectable } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { Session } from '../models/session.model';
import { StorageService } from './storage.service';
import { AuthService } from './auth.service';

const SESSIONS_KEY = 'serene_sessions';

/**
 * SessionService — CRUD for meditation sessions.
 *
 * Coordinates with AuthService to sync history with the Symfony backend.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly sessions$ = new BehaviorSubject<Session[]>([]);
  private readonly API_URL = 'http://localhost:8000/api/history';

  /** Observable stream of all sessions */
  readonly sessions: Observable<Session[]> = this.sessions$.asObservable();

  constructor(
    private readonly storage: StorageService,
    private readonly authService: AuthService,
    private readonly http: HttpClient
  ) {
    // Load data and handle sync when login state changes
    this.authService.currentUser.subscribe(() => {
      this.handleUserChange();
    });
  }

  private getHttpHeaders(): HttpHeaders {
    const token = this.authService.token;
    return new HttpHeaders({
      'Content-Type': 'application/json',
      'Authorization': token ? `Bearer ${token}` : ''
    });
  }

  private async handleUserChange(): Promise<void> {
    if (this.authService.isAuthenticated) {
      // 1. Sync offline/local sessions to backend
      await this.syncLocalSessions();
      // 2. Load from backend
      await this.loadFromBackend();
    } else {
      // Load local sessions
      await this.loadFromLocalStorage();
    }
  }

  private async syncLocalSessions(): Promise<void> {
    const local = await this.storage.get<Session[]>(SESSIONS_KEY);
    if (local && local.length > 0) {
      try {
        // Bulk upload to backend
        await firstValueFrom(
          this.http.post(this.API_URL, local, { headers: this.getHttpHeaders() })
        );
        // Clear local storage sessions after successful sync
        await this.storage.remove(SESSIONS_KEY);
      } catch (err) {
        console.error('Error syncing local sessions to backend:', err);
      }
    }
  }

  private async loadFromBackend(): Promise<void> {
    try {
      const data = await firstValueFrom(
        this.http.get<Session[]>(this.API_URL, { headers: this.getHttpHeaders() })
      );
      this.sessions$.next(data ?? []);
    } catch (err) {
      console.error('Error loading sessions from backend:', err);
      // Fallback to local cache if offline
      await this.loadFromLocalStorage();
    }
  }

  private async loadFromLocalStorage(): Promise<void> {
    const data = await this.storage.get<Session[]>(SESSIONS_KEY);
    this.sessions$.next(data ?? []);
  }

  /** Load sessions from storage / API (call once at startup) */
  async load(): Promise<void> {
    await this.handleUserChange();
  }

  /** Add a new session and persist */
  async add(session: Omit<Session, 'id'>): Promise<Session> {
    const id = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
    const s: Session = { ...session, id };
    
    // Update local BehaviorSubject immediately for responsive UI
    const currentSessions = this.sessions$.value;
    const updated = [...currentSessions, s];
    this.sessions$.next(updated);

    if (this.authService.isAuthenticated) {
      try {
        await firstValueFrom(
          this.http.post(this.API_URL, s, { headers: this.getHttpHeaders() })
        );
      } catch (err) {
        console.error('Failed to save session to backend, caching locally:', err);
        // Save to local storage for future sync when back online
        const local = await this.storage.get<Session[]>(SESSIONS_KEY) ?? [];
        await this.storage.set(SESSIONS_KEY, [...local, s]);
      }
    } else {
      // Save locally
      await this.storage.set(SESSIONS_KEY, updated);
    }
    return s;
  }

  /** Delete a session by id */
  async delete(id: string): Promise<void> {
    const updated = this.sessions$.value.filter((s) => s.id !== id);
    this.sessions$.next(updated);

    if (this.authService.isAuthenticated) {
      try {
        await firstValueFrom(
          this.http.delete(`${this.API_URL}/${id}`, { headers: this.getHttpHeaders() })
        );
      } catch (err) {
        console.error('Failed to delete session on backend:', err);
      }
    } else {
      await this.storage.set(SESSIONS_KEY, updated);
    }
  }

  /** Clear all sessions */
  async clearAll(): Promise<void> {
    const snapshot = [...this.sessions$.value];
    this.sessions$.next([]);
    await this.storage.remove(SESSIONS_KEY);

    if (this.authService.isAuthenticated) {
      for (const s of snapshot) {
        try {
          await firstValueFrom(
            this.http.delete(`${this.API_URL}/${s.id}`, { headers: this.getHttpHeaders() })
          );
        } catch (err) {
          console.error(`Failed to delete session ${s.id} on backend during clearAll:`, err);
        }
      }
    }
  }

  /** Current snapshot (synchronous) */
  get snapshot(): Session[] {
    return this.sessions$.value;
  }
}
