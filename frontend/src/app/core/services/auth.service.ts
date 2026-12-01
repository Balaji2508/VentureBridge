import { Injectable, signal, computed, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User, AuthResponse, LoginRequest, RegisterRequest } from '../models/auth.models';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);

  // Angular Signals for reactive state management
  currentUser = signal<User | null>(null);
  token = signal<string | null>(null);
  isAuthenticated = computed(() => !!this.currentUser());
  userRole = computed(() => this.currentUser()?.primaryRole || null);

  constructor() {
    this.restoreSession();
  }

  private restoreSession(): void {
    const savedToken = localStorage.getItem('vb_access_token');
    const savedUser = localStorage.getItem('vb_user');

    if (savedToken && savedUser) {
      try {
        this.token.set(savedToken);
        this.currentUser.set(JSON.parse(savedUser));
      } catch (e) {
        this.logout();
      }
    }
  }

  login(credentials: LoginRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http.post<ApiResponse<AuthResponse>>(`${environment.apiUrl}/auth/login`, credentials).pipe(
      tap(response => {
        if (response.success && response.data) {
          this.setSession(response.data);
        }
      })
    );
  }

  register(data: RegisterRequest): Observable<ApiResponse<AuthResponse>> {
    return this.http.post<ApiResponse<AuthResponse>>(`${environment.apiUrl}/auth/register`, data).pipe(
      tap(response => {
        if (response.success && response.data) {
          this.setSession(response.data);
        }
      })
    );
  }

  requestPasswordResetOtp(email: string): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${environment.apiUrl}/auth/forgot-password`, { email });
  }

  verifyResetOtp(email: string, otp: string): Observable<ApiResponse<{ resetToken: string; message: string }>> {
    return this.http.post<ApiResponse<{ resetToken: string; message: string }>>(
      `${environment.apiUrl}/auth/verify-reset-otp`,
      { email, otp }
    );
  }

  resetPassword(payload: {
    email: string;
    resetToken: string;
    newPassword: string;
    confirmPassword: string;
  }): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${environment.apiUrl}/auth/reset-password`, payload);
  }

  refreshCurrentUser(): Observable<ApiResponse<User>> {
    return this.http.get<ApiResponse<User>>(`${environment.apiUrl}/auth/me`).pipe(
      tap(response => {
        if (response.success && response.data) {
          this.syncUserSummary(response.data);
        }
      })
    );
  }

  updateProfileName(firstName: string, lastName: string): Observable<ApiResponse<User>> {
    return this.http.put<ApiResponse<User>>(`${environment.apiUrl}/auth/profile`, {
      firstName,
      lastName
    }).pipe(
      tap(response => {
        if (response.success && response.data) {
          this.syncUserSummary(response.data);
        }
      })
    );
  }

  syncUserSummary(user: User): void {
    const existing = this.currentUser();
    const merged: User = {
      ...(existing || {}),
      ...user,
      fullName: user.fullName || `${user.firstName || ''} ${user.lastName || ''}`.trim()
    };
    localStorage.setItem('vb_user', JSON.stringify(merged));
    this.currentUser.set(merged);
  }

  private setSession(authData: AuthResponse): void {
    const token = authData.accessToken || authData.token || '';
    localStorage.setItem('vb_access_token', token);
    if (authData.refreshToken) {
      localStorage.setItem('vb_refresh_token', authData.refreshToken);
    }
    this.token.set(token);
    this.syncUserSummary(authData.user);
  }

  logout(): void {
    localStorage.removeItem('vb_access_token');
    localStorage.removeItem('vb_refresh_token');
    localStorage.removeItem('vb_user');

    this.token.set(null);
    this.currentUser.set(null);
    this.router.navigate(['/']);
  }

  hasRole(role: string): boolean {
    const user = this.currentUser();
    if (!user) return false;
    const cleanRole = role.replace('ROLE_', '').toUpperCase();
    const userRole = (user.primaryRole || '').replace('ROLE_', '').toUpperCase();
    if (userRole === cleanRole) return true;
    return (user.roles || []).some(r => r.replace('ROLE_', '').toUpperCase() === cleanRole);
  }

  getDashboardRoute(): string {
    const user = this.currentUser();
    const role = (user?.primaryRole || '').replace('ROLE_', '').toUpperCase();
    switch (role) {
      case 'ADMIN': return '/admin/dashboard';
      case 'FOUNDER': return '/founder/dashboard';
      case 'INVESTOR': return '/investor/dashboard';
      case 'CUSTOMER': return '/customer/dashboard';
      default: return '/';
    }
  }
}
