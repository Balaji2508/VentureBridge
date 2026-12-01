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
    <div class="auth-wrapper min-vh-100 d-flex align-items-center justify-content-center py-5">
      <div class="container" style="max-width: 480px;">

        <div class="card border-0 shadow-lg rounded-5 p-4 p-md-5 auth-card position-relative">

          <!-- Logo & Header -->
          <div class="text-center mb-4">
            <app-brand-logo size="lg" [showTagline]="false"></app-brand-logo>
            <h3 class="fw-bold text-navy mt-3 mb-1">{{ pageTitle() }}</h3>
            <p class="text-slate small">{{ pageSubtitle() }}</p>
          </div>

          @if (errorMessage()) {
            <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3 d-flex align-items-center gap-2" role="alert">
              <span>⚠️</span>
              <span>{{ errorMessage() }}</span>
            </div>
          }

          <!-- Login Form -->
          <form [formGroup]="loginForm" (ngSubmit)="onSubmit($event)" novalidate>

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy" for="login-email">
                Email Address <span class="text-danger">*</span>
              </label>
              <input
                id="login-email"
                type="email"
                class="form-control py-2 px-3 rounded-3"
                placeholder="Enter your email address"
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
                <label class="form-label small fw-semibold text-navy mb-0" for="login-password">
                  Password <span class="text-danger">*</span>
                </label>
                <a routerLink="/forgot-password" class="small fw-semibold text-gold text-decoration-none">
                  Forgot Password?
                </a>
              </div>
              <input
                id="login-password"
                type="password"
                class="form-control py-2 px-3 rounded-3"
                placeholder="Enter your password"
                formControlName="password"
                autocomplete="current-password"
                (input)="clearError()"
                [class.is-invalid]="hasError('password')"
              />
              @if (hasError('password')) {
                <div class="invalid-feedback d-block small">
                  {{ getError('password', { required: 'Please enter your password.', minlength: 'Password must be at least 6 characters.' }) }}
                </div>
              }
            </div>

            <button
              type="submit"
              class="btn btn-gold w-100 py-3 rounded-pill fw-semibold shadow-sm mb-3 d-flex align-items-center justify-content-center gap-2"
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
              <span class="badge bg-light text-navy px-2 py-1 rounded-pill small" style="font-size: 0.75rem;">
                Quick Email Prefill
              </span>
            </div>
            <div class="d-grid gap-2">
              <div class="row g-2">
                <div class="col-4">
                  <button type="button" class="btn btn-sm btn-outline-secondary w-100 rounded-3 small py-1" (click)="fillDemo('founder')">
                    🚀 Founder
                  </button>
                </div>
                <div class="col-4">
                  <button type="button" class="btn btn-sm btn-outline-secondary w-100 rounded-3 small py-1" (click)="fillDemo('investor')">
                    💼 Investor
                  </button>
                </div>
                <div class="col-4">
                  <button type="button" class="btn btn-sm btn-outline-secondary w-100 rounded-3 small py-1" (click)="fillDemo('customer')">
                    🛒 Customer
                  </button>
                </div>
              </div>
            </div>
          </div>

          <div class="text-center mt-4">
            <p class="text-slate small mb-0">
              Don't have an account?
              <a routerLink="/register" class="fw-semibold text-gold text-decoration-none ms-1">Register Now</a>
            </p>
          </div>

        </div>

      </div>
    </div>
  `,
  styles: [`
    .auth-wrapper {
      background: var(--color-bg-secondary);
      min-height: 100vh;
      transition: background 0.3s ease;
    }
    .auth-card {
      background-color: var(--color-card-primary);
      border: 1px solid var(--border-color) !important;
      color: var(--color-text-primary);
      transition: all 0.3s ease;
    }
    .form-control {
      background-color: var(--color-card-primary);
      color: var(--color-text-primary);
      border-color: var(--border-color);
    }
    .form-control:focus {
      background-color: var(--color-card-primary);
      color: var(--color-text-primary);
      border-color: var(--color-gold);
      box-shadow: 0 0 0 0.25rem rgba(233, 184, 95, 0.25);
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
