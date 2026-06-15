import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Session } from '../models/session.model';
import { StorageService } from './storage.service';

const SESSIONS_KEY = 'serene_sessions';

/**
 * SessionService — CRUD for meditation sessions.
 *
 * Maintains an in-memory BehaviorSubject synchronised with localStorage.
 */
@Injectable({ providedIn: 'root' })
export class SessionService {
  private readonly sessions$ = new BehaviorSubject<Session[]>([]);

  /** Observable stream of all sessions */
  readonly sessions: Observable<Session[]> = this.sessions$.asObservable();

  constructor(private readonly storage: StorageService) {}

  /** Load sessions from storage (call once at startup) */
  async load(): Promise<void> {
    const data = await this.storage.get<Session[]>(SESSIONS_KEY);
    this.sessions$.next(data ?? []);
  }

  /** Add a new session and persist */
  async add(session: Omit<Session, 'id'>): Promise<Session> {
    const id = typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : Math.random().toString(36).substring(2, 15) + Date.now().toString(36);
    const s: Session = { ...session, id };
    const updated = [...this.sessions$.value, s];
    this.sessions$.next(updated);
    await this.storage.set(SESSIONS_KEY, updated);
    return s;
  }

  /** Delete a session by id */
  async delete(id: string): Promise<void> {
    const updated = this.sessions$.value.filter((s) => s.id !== id);
    this.sessions$.next(updated);
    await this.storage.set(SESSIONS_KEY, updated);
  }

  /** Clear all sessions */
  async clearAll(): Promise<void> {
    this.sessions$.next([]);
    await this.storage.remove(SESSIONS_KEY);
  }

  /** Current snapshot (synchronous) */
  get snapshot(): Session[] {
    return this.sessions$.value;
  }
}
