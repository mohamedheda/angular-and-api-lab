import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, EMPTY, finalize, Observable, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { LoginRequest, LoginResponse, RegisterRequest } from '../models/auth.models';
import { parseHttpErrorMessages } from '../utils/http-error';

const TOKEN_KEY = 'access_token';
const EMAIL_KEY = 'user_email';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);

  private readonly token = signal<string | null>(this.readStoredToken());
  private readonly userEmail = signal<string | null>(this.readStoredEmail());

  readonly isAuthenticated = computed(() => !!this.token());
  readonly email = this.userEmail.asReadonly();

  login(credentials: LoginRequest): Observable<LoginResponse> {
    const url = `${environment.apiUrl}/api/Auth/login`;
    return this.http.post<LoginResponse>(url, credentials).pipe(
      tap((res) => this.persistSession(res.token, credentials.email)),
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  register(body: RegisterRequest): Observable<string> {
    const url = `${environment.apiUrl}/api/Auth/register`;
    return this.http.post(url, body, { responseType: 'text' }).pipe(
      catchError((err) => throwError(() => parseHttpErrorMessages(err))),
    );
  }

  /**
   * Calls POST /api/Auth/logout (204 No Content), then clears the JWT and session on the client.
   * If the request fails, the client is still cleared so the token is no longer used.
   */
  logout(): void {
    const url = `${environment.apiUrl}/api/Auth/logout`;
    this.http
      .post(url, null, { observe: 'response' })
      .pipe(
        catchError(() => EMPTY),
        finalize(() => this.clearClientSession()),
      )
      .subscribe();
  }

  private clearClientSession(): void {
    sessionStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(EMAIL_KEY);
    this.token.set(null);
    this.userEmail.set(null);
    void this.router.navigate(['/login']);
  }

  private persistSession(tokenValue: string, email: string): void {
    sessionStorage.setItem(TOKEN_KEY, tokenValue);
    sessionStorage.setItem(EMAIL_KEY, email);
    this.token.set(tokenValue);
    this.userEmail.set(email);
  }

  private readStoredToken(): string | null {
    return sessionStorage.getItem(TOKEN_KEY);
  }

  private readStoredEmail(): string | null {
    return sessionStorage.getItem(EMAIL_KEY);
  }
}
