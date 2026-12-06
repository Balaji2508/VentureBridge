import { Component, OnInit, inject, signal, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { BrandLogoComponent } from '../../../shared/components/brand-logo/brand-logo.component';
import { applyServerValidationErrors, getControlErrorMessage, showFieldError } from '../../../core/validators/form-error.util';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, BrandLogoComponent],
  template: `
    <div class="auth-wrapper min-vh-100 d-flex align-items-center justify-content-center py-5 px-3">
      <div class="container" style="max-width: 440px;">

        <div class="auth-card vb-surface p-4 p-md-5 position-relative">

          <!-- Logo & Header -->
          <div class="text-center mb-4">
            <div class="d-flex justify-content-center mb-2">
              <app-brand-logo size="md" [showTagline]="false"></app-brand-logo>
            </div>
            <h1 class="h4 fw-bold text-navy mt-3 mb-1" style="letter-spacing: -0.02em;">{{ pageTitle() }}</h1>
            <p class="text-slate small mb-0">{{ pageSubtitle() }}</p>
          </div>

          @if (errorMessage()) {
            <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3 d-flex align-items-center gap-2" role="alert">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="flex-shrink-0"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <!-- Login Form -->
          <form [formGroup]="loginForm" (ngSubmit)="onSubmit($event)" novalidate>

            <div class="mb-3">
              <label class="form-label" for="login-email">
                Email Address <span class="text-danger">*</span>
              </label>
              <input
                id="login-email"
                type="email"
                class="form-control"
                placeholder="name@company.in"
                formControlName="email"
                autocomplete="email"
                (input)="clearError()"
                [class.is-invalid]="hasError('email')"
              />
              @if (hasError('email')) {
                <div class="invalid-feedback d-block small">
                  {{ getError('email', { required: 'Please enter your email address.', email: 'Enter a valid email address.' }) }}
                </div>
              }
            </div>

            <div class="mb-4">
              <div class="d-flex justify-content-between align-items-center mb-1">
                <label class="form-label mb-0" for="login-password">
                  Password <span class="text-danger">*</span>
                </label>
                <a routerLink="/forgot-password" class="small fw-semibold text-gold text-decoration-none">
                  Forgot Password?
                </a>
              </div>
              <div class="input-group">
                <input
                  id="login-password"
                  [type]="showPassword() ? 'text' : 'password'"
                  class="form-control"
                  placeholder="Enter your password"
                  formControlName="password"
                  autocomplete="current-password"
                  (input)="clearError()"
                  [class.is-invalid]="hasError('password')"
                />
                <button
                  type="button"
                  class="btn btn-outline-secondary px-3"
                  (click)="showPassword.set(!showPassword())"
                  [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'">
                  @if (showPassword()) {
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9.88 9.88a3 3 0 1 0 4.24 4.24"/><path d="M10.73 5.08A10.43 10.43 0 0 1 12 5c7 0 10 7 10 7a13.16 13.16 0 0 1-1.67 2.68"/><path d="M6.61 6.61A13.526 13.526 0 0 0 2 12s3 7 10 7a9.74 9.74 0 0 0 5.39-1.61"/><line x1="2" x2="22" y1="2" y2="22"/></svg>
                  } @else {
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                  }
                </button>
              </div>
              @if (hasError('password')) {
                <div class="invalid-feedback d-block small">
                  {{ getError('password', { required: 'Please enter your password.', minlength: 'Password must be at least 6 characters.' }) }}
                </div>
              }
            </div>

            <button
              type="submit"
              class="btn btn-gold w-100 py-2 mb-3 d-flex align-items-center justify-content-center gap-2"
              [disabled]="isLoading()">
              @if (isLoading()) {
                <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                <span>Signing In...</span>
              } @else {
                <span>Sign In to Portal</span>
              }
            </button>
          </form>

          <!-- Quick Email Prefill (Passwords are never stored in client code) -->
          <div class="demo-logins mt-3 pt-3 border-top">
            <div class="text-center mb-2">
              <span class="text-muted text-uppercase fw-semibold" style="font-size: 0.68rem; letter-spacing: 0.06em;">
                Quick Email Prefill
              </span>
            </div>
            <div class="row g-2">
              <div class="col-4">
                <button type="button" class="btn btn-sm btn-pill-subtle w-100" (click)="fillDemo('founder')">
                  Founder
                </button>
              </div>
              <div class="col-4">
                <button type="button" class="btn btn-sm btn-pill-subtle w-100" (click)="fillDemo('investor')">
                  Investor
                </button>
              </div>
              <div class="col-4">
                <button type="button" class="btn btn-sm btn-pill-subtle w-100" (click)="fillDemo('customer')">
                  Customer
                </button>
              </div>
            </div>
          </div>

          <div class="text-center mt-4">
            <p class="text-slate small mb-0">
              Don't have an account?
              <a routerLink="/register" class="fw-semibold text-gold text-decoration-none ms-1">Create Account</a>
            </p>
          </div>

        </div>

      </div>
    </div>
  `,
  styles: [`
    .auth-wrapper {
      background:
        radial-gradient(60% 50% at 50% 0%, var(--vb-accent-tint), transparent 65%),
        var(--vb-canvas);
      min-height: 100vh;
    }
    .auth-card {
      border-radius: var(--vb-radius-lg) !important;
      box-shadow: var(--vb-shadow-md) !important;
    }
  `]
})
export class LoginComponent implements OnInit {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);
  private cdr = inject(ChangeDetectorRef);

  isLoading = signal<boolean>(false);
  submitted = signal<boolean>(false);
  showPassword = signal<boolean>(false);
  errorMessage = signal<string>('');
  pageTitle = signal<string>('Welcome Back');
  pageSubtitle = signal<string>('Sign in with your registered email address');

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(6)]]
  });

  ngOnInit(): void {
    const roleHint = this.route.snapshot.data['roleHint'] || this.route.snapshot.queryParams['role'];
    if (roleHint) {
      this.applyRoleHint(roleHint.toLowerCase());
    }
  }

  private applyRoleHint(role: string): void {
    switch (role) {
      case 'founder':
        this.pageTitle.set('Founder Portal Sign In');
        this.pageSubtitle.set('Showcase your startup and connect with investors');
        this.fillDemo('founder');
        break;
      case 'investor':
        this.pageTitle.set('Investor Desk Sign In');
        this.pageSubtitle.set('Discover high-conviction Indian startups & deal flow');
        this.fillDemo('investor');
        break;
      case 'customer':
        this.pageTitle.set('Enterprise Customer Sign In');
        this.pageSubtitle.set('Procure cutting-edge enterprise startup solutions');
        this.fillDemo('customer');
        break;
      case 'admin':
        this.pageTitle.set('SuperAdmin Console Sign In');
        this.pageSubtitle.set('Platform telemetry, verifications & governance');
        this.loginForm.patchValue({ email: '', password: '' });
        break;
    }
    this.cdr.markForCheck();
  }

  clearError(): void {
    if (this.errorMessage()) {
      this.errorMessage.set('');
      this.cdr.markForCheck();
    }
  }

  hasError(controlName: string): boolean {
    return showFieldError(this.loginForm.get(controlName), this.submitted());
  }

  getError(controlName: string, labels: { required?: string; email?: string; minlength?: string } = {}): string {
    return getControlErrorMessage(this.loginForm.get(controlName), labels);
  }

  fillDemo(role: 'founder' | 'investor' | 'customer'): void {
    const emails: Record<'founder' | 'investor' | 'customer', string> = {
      founder: 'founder@venturebridge.com',
      investor: 'investor@venturebridge.com',
      customer: 'customer@venturebridge.com'
    };
    this.loginForm.patchValue({ email: emails[role], password: '' });
    this.errorMessage.set('');
    this.cdr.markForCheck();
  }

  onSubmit(event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }

    const rawEmail = String(this.loginForm.get('email')?.value ?? '').trim().toLowerCase();
    if (rawEmail !== this.loginForm.get('email')?.value) {
      this.loginForm.patchValue({ email: rawEmail }, { emitEvent: false });
      this.loginForm.get('email')?.updateValueAndValidity();
    }

    this.submitted.set(true);

    if (this.loginForm.invalid) {
      this.loginForm.markAllAsTouched();
      this.errorMessage.set('Please enter a valid email address and password.');
      this.cdr.markForCheck();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.cdr.markForCheck();

    const payload = {
      email: String(this.loginForm.value.email).trim().toLowerCase(),
      password: this.loginForm.value.password
    };

    this.authService.login(payload).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res && res.success) {
          const returnUrl = this.route.snapshot.queryParams['returnUrl'];
          if (returnUrl && returnUrl !== '/login' && !returnUrl.startsWith('/login')) {
            this.router.navigateByUrl(returnUrl);
          } else {
            const dashboardRoute = this.authService.getDashboardRoute();
            this.router.navigateByUrl(dashboardRoute);
          }
        } else {
          this.errorMessage.set(res?.message || 'Login failed. Please check your credentials.');
        }
        this.cdr.markForCheck();
      },
      error: (err) => {
        this.isLoading.set(false);
        let msg = applyServerValidationErrors(this.loginForm, err);
        if (err.status === 401) {
          msg = err.error?.message || 'Invalid email address or password.';
        } else if (err.status === 403) {
          msg = err.error?.message || 'Account is suspended or inactive. Please contact support.';
        }
        this.errorMessage.set(msg);
        this.cdr.markForCheck();
      }
    });
  }
}
