import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable, firstValueFrom } from 'rxjs';
import { StorageService } from './storage.service';

export interface UserSession {
  username: string;
  token: string;
}

const USER_SESSION_KEY = 'serene_user_session';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly API_URL = 'http://localhost:8000/api';
  private readonly currentUser$ = new BehaviorSubject<UserSession | null>(null);

  /** Observable stream of the currently logged-in user */
  readonly currentUser: Observable<UserSession | null> = this.currentUser$.asObservable();

  constructor(
    private readonly http: HttpClient,
    private readonly storage: StorageService
  ) {
    this.initSession();
  }

  /** Initialize session from storage at startup */
  private async initSession(): Promise<void> {
    const session = await this.storage.get<UserSession>(USER_SESSION_KEY);
    if (session) {
      this.currentUser$.next(session);
    }
  }

  /** Get token synchronously for interceptors or fast access */
  get token(): string | null {
    return this.currentUser$.value?.token ?? null;
  }

  /** Get current username */
  get username(): string | null {
    return this.currentUser$.value?.username ?? null;
  }

  /** Check if the user is authenticated */
  get isAuthenticated(): boolean {
    return this.currentUser$.value !== null;
  }

  /** Register a new user */
  register(username: string, password: string): Observable<any> {
    return this.http.post(`${this.API_URL}/register`, { username, password });
  }

  /** Log in a user and save their session */
  async login(username: string, password: string): Promise<UserSession> {
    const res = await firstValueFrom(
      this.http.post<UserSession>(`${this.API_URL}/login`, { username, password })
    );
    this.currentUser$.next(res);
    await this.storage.set(USER_SESSION_KEY, res);
    return res;
  }

  /** Log out and clear the session */
  async logout(): Promise<void> {
    this.currentUser$.next(null);
    await this.storage.remove(USER_SESSION_KEY);
  }
}
