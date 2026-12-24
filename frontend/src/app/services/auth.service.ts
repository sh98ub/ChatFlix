import { Injectable, computed, signal } from '@angular/core';
import { environment } from '../../environments/environment';
import { AuthResponse, User, extractErrorMessage } from '../models';

const TOKEN_STORAGE_KEY = 'chatflix_auth_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly baseUrl = environment.apiBaseUrl.replace(/\/$/, '');

  // Angular signals hold the current login state and automatically update the UI.
  readonly token = signal<string>(this.readStoredToken());
  readonly user = signal<User | null>(null);
  readonly isLoading = signal<boolean>(Boolean(this.token()));
  readonly isAuthenticated = computed(() => Boolean(this.user()));

  constructor() {
    this.hydrateUser();
  }

  private readStoredToken(): string {
    try {
      return localStorage.getItem(TOKEN_STORAGE_KEY) || '';
    } catch {
      return '';
    }
  }

  private writeStoredToken(token: string): void {
    try {
      if (token) {
        localStorage.setItem(TOKEN_STORAGE_KEY, token);
      } else {
        localStorage.removeItem(TOKEN_STORAGE_KEY);
      }
    } catch {
      // Ignore storage errors so the app keeps working.
    }
  }

  // When the page reloads, verify the saved token and load the user's profile.
  private async hydrateUser(): Promise<void> {
    const currentToken = this.token();
    if (!currentToken) {
      this.user.set(null);
      this.isLoading.set(false);
      return;
    }

    try {
      const response = await fetch(`${this.baseUrl}/api/auth/me`, {
        headers: { Authorization: `Bearer ${currentToken}` },
      });

      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          this.writeStoredToken('');
          this.token.set('');
          this.user.set(null);
        }
        return;
      }

      const profile = (await response.json()) as User;
      this.user.set(profile);
    } catch {
      // Keep the token if the server is temporarily unreachable.
    } finally {
      this.isLoading.set(false);
    }
  }

  async signup(fullName: string, email: string, password: string): Promise<User> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/auth/signup`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ full_name: fullName, email, password }),
      });
    } catch {
      throw new Error('Could not reach the server. Please try again.');
    }

    if (!response.ok) {
      throw new Error(
        await extractErrorMessage(
          response,
          'Could not create your account right now. Please try again.'
        )
      );
    }

    const data = (await response.json()) as AuthResponse;
    this.writeStoredToken(data.token);
    this.token.set(data.token);
    this.user.set(data.user);
    return data.user;
  }

  async login(email: string, password: string): Promise<User> {
    let response: Response;
    try {
      response = await fetch(`${this.baseUrl}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
    } catch {
      throw new Error('Could not reach the server. Please try again.');
    }

    if (!response.ok) {
      throw new Error(
        await extractErrorMessage(
          response,
          'Could not sign you in right now. Please try again.'
        )
      );
    }

    const data = (await response.json()) as AuthResponse;
    this.writeStoredToken(data.token);
    this.token.set(data.token);
    this.user.set(data.user);
    return data.user;
  }

  async logout(): Promise<void> {
    const currentToken = this.token();
    this.writeStoredToken('');
    this.token.set('');
    this.user.set(null);

    if (currentToken) {
      try {
        await fetch(`${this.baseUrl}/api/auth/logout`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${currentToken}` },
        });
      } catch {
        // Best-effort logout; local state is already cleared.
      }
    }
  }
}
