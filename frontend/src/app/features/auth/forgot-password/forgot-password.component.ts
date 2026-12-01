import { Component, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { BrandLogoComponent } from '../../../shared/components/brand-logo/brand-logo.component';
import { IndiaFormValidators } from '../../../core/validators/india-form.validators';
import { getControlErrorMessage, showFieldError } from '../../../core/validators/form-error.util';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, BrandLogoComponent],
  template: `
    <div class="auth-wrapper d-flex align-items-center justify-content-center py-5 px-3">
      <div class="auth-card card border-0 shadow-sm rounded-4 p-4 p-md-5 w-100" style="max-width: 480px;">

        <div class="text-center mb-4">
          <div class="d-flex justify-content-center mb-2">
            <app-brand-logo size="md" [showTagline]="false"></app-brand-logo>
          </div>
          <h3 class="font-serif fw-bold text-navy mt-2 mb-1">Founder Password Recovery</h3>
          <p class="text-slate small mb-0">
            @switch (step()) {
              @case ('email') { Enter your registered Founder email address to receive a 6-digit OTP }
              @case ('otp') { Enter the 6-digit verification OTP sent to your registered email }
              @case ('reset') { Create a strong new password for your Founder account }
              @case ('done') { Your password has been reset cleanly }
            }
          </p>
        </div>

        <!-- Step progress indicator -->
        <div class="d-flex align-items-center justify-content-between gap-2 mb-4 px-2">
          <div class="step-pill flex-fill text-center py-1 rounded-pill small fw-semibold"
               [ngClass]="step() === 'email' ? 'step-active' : 'step-complete'">
            1. Email
          </div>
          <div class="step-pill flex-fill text-center py-1 rounded-pill small fw-semibold"
               [ngClass]="step() === 'otp' ? 'step-active' : (step() === 'reset' || step() === 'done' ? 'step-complete' : 'step-idle')">
            2. Verify OTP
          </div>
          <div class="step-pill flex-fill text-center py-1 rounded-pill small fw-semibold"
               [ngClass]="step() === 'reset' ? 'step-active' : (step() === 'done' ? 'step-complete' : 'step-idle')">
            3. New Password
          </div>
        </div>

        @if (infoMessage()) {
          <div class="alert alert-success border-0 rounded-3 small py-2 mb-3">
            {{ infoMessage() }}
          </div>
        }

        @if (errorMessage()) {
          <div class="alert alert-danger border-0 rounded-3 small py-2 mb-3">
            {{ errorMessage() }}
          </div>
        }

        <!-- STEP 1: Email Request -->
        @if (step() === 'email') {
          <form [formGroup]="emailForm" (ngSubmit)="onSendOtp()" novalidate>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy" for="fp-email">
                Registered Founder Email <span class="text-danger">*</span>
              </label>
              <input
                id="fp-email"
                type="email"
                class="form-control py-2 px-3 rounded-3"
                formControlName="email"
                placeholder="founder@company.in"
                autocomplete="email"
                (input)="clearAlerts()"
                [class.is-invalid]="isInvalid(emailForm, 'email', emailSubmitted())" />
              @if (isInvalid(emailForm, 'email', emailSubmitted())) {
                <div class="invalid-feedback d-block small">
                  {{ getMsg(emailForm, 'email', { required: 'Please enter your registered email address.', email: 'Enter a valid email address.' }) }}
                </div>
              }
            </div>

            <button
              type="submit"
              class="btn btn-gold w-100 py-2.5 rounded-pill fw-semibold shadow-sm d-flex align-items-center justify-content-center gap-2"
              [disabled]="isBusy()">
              @if (isBusy()) {
                <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                <span>Sending OTP...</span>
              } @else {
                <span>Send OTP</span>
              }
            </button>
          </form>
        }

        <!-- STEP 2: Verify OTP -->
        @if (step() === 'otp') {
          <form [formGroup]="otpForm" (ngSubmit)="onVerifyOtp()" novalidate>
            <div class="mb-3 p-3 rounded-3 border bg-body-tertiary small d-flex justify-content-between align-items-center gap-2">
              <div class="text-truncate">
                <span class="text-slate">Email: </span>
                <strong class="text-navy">{{ targetEmail() }}</strong>
              </div>
              <button type="button" class="btn btn-link btn-sm p-0 text-gold fw-semibold text-decoration-none flex-shrink-0" (click)="changeEmail()">
                Change
              </button>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy" for="fp-otp">
                6-Digit Verification OTP <span class="text-danger">*</span>
              </label>
              <input
                id="fp-otp"
                type="text"
                inputmode="numeric"
                maxlength="6"
                class="form-control py-2 px-3 rounded-3 font-monospace text-center fs-5 tracking-widest"
                formControlName="otp"
                placeholder="000000"
                autocomplete="one-time-code"
                (input)="clearAlerts()"
                [class.is-invalid]="isInvalid(otpForm, 'otp', otpSubmitted())" />
              @if (isInvalid(otpForm, 'otp', otpSubmitted())) {
                <div class="invalid-feedback d-block small">
                  {{ getMsg(otpForm, 'otp', { required: 'Please enter the 6-digit OTP sent to your email.', pattern: 'OTP must be a 6-digit numeric code.' }) }}
                </div>
              }
              <div class="form-text text-slate small">
                Code expires in 5 minutes. Valid for Founder accounts only.
              </div>
            </div>

            <button
              type="submit"
              class="btn btn-gold w-100 py-2.5 rounded-pill fw-semibold shadow-sm mb-3 d-flex align-items-center justify-content-center gap-2"
              [disabled]="isBusy()">
              @if (isBusy()) {
                <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                <span>Verifying OTP...</span>
              } @else {
                <span>Verify OTP</span>
              }
            </button>

            <div class="text-center">
              <button
                type="button"
                class="btn btn-outline-secondary btn-sm rounded-pill px-3"
                [disabled]="isBusy() || cooldownSeconds() > 0"
                (click)="onResendOtp()">
                @if (cooldownSeconds() > 0) {
                  Resend OTP in {{ cooldownSeconds() }}s
                } @else {
                  Resend OTP
                }
              </button>
            </div>
          </form>
        }

        <!-- STEP 3: Reset Password -->
        @if (step() === 'reset') {
          <form [formGroup]="resetForm" (ngSubmit)="onResetPassword()" novalidate>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy" for="fp-new-pwd">
                New Password <span class="text-danger">*</span>
              </label>
              <div class="input-group">
                <input
                  id="fp-new-pwd"
                  [type]="showNewPassword() ? 'text' : 'password'"
                  class="form-control py-2 px-3 rounded-start-3"
                  formControlName="newPassword"
                  placeholder="Min 8 chars, upper, lower & number"
                  autocomplete="new-password"
                  (input)="clearAlerts()"
                  [class.is-invalid]="isInvalid(resetForm, 'newPassword', resetSubmitted())" />
                <button
                  type="button"
                  class="btn btn-outline-secondary rounded-end-3 px-3 small"
                  (click)="showNewPassword.set(!showNewPassword())"
                  [attr.aria-label]="showNewPassword() ? 'Hide password' : 'Show password'">
                  {{ showNewPassword() ? 'Hide' : 'Show' }}
                </button>
              </div>
              @if (isInvalid(resetForm, 'newPassword', resetSubmitted())) {
                <div class="invalid-feedback d-block small">
                  {{ getMsg(resetForm, 'newPassword', { required: 'Please enter a new password.' }) }}
                </div>
              }
            </div>

            <div class="mb-4">
              <label class="form-label small fw-semibold text-navy" for="fp-confirm-pwd">
                Confirm New Password <span class="text-danger">*</span>
              </label>
              <div class="input-group">
                <input
                  id="fp-confirm-pwd"
                  [type]="showConfirmPassword() ? 'text' : 'password'"
                  class="form-control py-2 px-3 rounded-start-3"
                  formControlName="confirmPassword"
                  placeholder="Re-enter your new password"
                  autocomplete="new-password"
                  (input)="clearAlerts()"
                  [class.is-invalid]="isInvalid(resetForm, 'confirmPassword', resetSubmitted())" />
                <button
                  type="button"
                  class="btn btn-outline-secondary rounded-end-3 px-3 small"
                  (click)="showConfirmPassword.set(!showConfirmPassword())"
                  [attr.aria-label]="showConfirmPassword() ? 'Hide confirmation password' : 'Show confirmation password'">
                  {{ showConfirmPassword() ? 'Hide' : 'Show' }}
                </button>
              </div>
              @if (isInvalid(resetForm, 'confirmPassword', resetSubmitted())) {
                <div class="invalid-feedback d-block small">
                  {{ getMsg(resetForm, 'confirmPassword', { required: 'Please confirm your new password.' }) }}
                </div>
              }
            </div>

            <button
              type="submit"
              class="btn btn-gold w-100 py-2.5 rounded-pill fw-semibold shadow-sm d-flex align-items-center justify-content-center gap-2"
              [disabled]="isBusy()">
              @if (isBusy()) {
                <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                <span>Resetting Password...</span>
              } @else {
                <span>Reset Password</span>
              }
            </button>
          </form>
        }

        <!-- STEP 4: Completed -->
        @if (step() === 'done') {
          <div class="text-center py-2">
            <p class="text-slate small mb-3">
              Redirecting you to the Sign In page shortly...
            </p>
            <a routerLink="/login" class="btn btn-gold rounded-pill px-4 py-2 fw-semibold">
              Return to Sign In
            </a>
          </div>
        }

        <div class="text-center mt-4 pt-3 border-top">
          <a routerLink="/login" class="small fw-semibold text-gold text-decoration-none">
            ← Back to Sign In
          </a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-wrapper {
      background: var(--color-bg-secondary);
      min-height: 100vh;
    }
    .auth-card {
      background-color: var(--color-card-primary);
      border: 1px solid var(--border-color) !important;
      color: var(--color-text-primary);
    }
    .step-pill {
      font-size: 0.72rem;
      border: 1px solid var(--border-color);
    }
    .step-active {
      background: rgba(197, 138, 40, 0.16);
      color: var(--color-gold);
      border-color: var(--color-gold);
    }
    .step-complete {
      background: rgba(22, 163, 74, 0.14);
      color: #16a34a;
      border-color: rgba(22, 163, 74, 0.35);
    }
    .step-idle {
      color: var(--color-text-muted);
      background: transparent;
    }
    .tracking-widest {
      letter-spacing: 0.35rem;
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
      box-shadow: 0 0 0 0.2rem rgba(233, 184, 95, 0.25);
    }
  `]
})
export class ForgotPasswordComponent implements OnDestroy {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  step = signal<'email' | 'otp' | 'reset' | 'done'>('email');
  targetEmail = signal('');
  resetToken = signal('');
  isBusy = signal(false);
  infoMessage = signal('');
  errorMessage = signal('');
  cooldownSeconds = signal(0);

  emailSubmitted = signal(false);
  otpSubmitted = signal(false);
  resetSubmitted = signal(false);
  showNewPassword = signal(false);
  showConfirmPassword = signal(false);

  private cooldownTimer: ReturnType<typeof setInterval> | null = null;
  private redirectTimer: ReturnType<typeof setTimeout> | null = null;

  emailForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]]
  });

  otpForm: FormGroup = this.fb.group({
    otp: ['', [Validators.required, Validators.pattern(/^\d{6}$/)]]
  });

  resetForm: FormGroup = this.fb.group({
    newPassword: ['', [Validators.required, IndiaFormValidators.strongPassword]],
    confirmPassword: ['', [Validators.required]]
  }, {
    validators: [IndiaFormValidators.matchField('newPassword', 'confirmPassword')]
  });

  ngOnDestroy(): void {
    if (this.cooldownTimer) clearInterval(this.cooldownTimer);
    if (this.redirectTimer) clearTimeout(this.redirectTimer);
  }

  clearAlerts(): void {
    this.errorMessage.set('');
  }

  isInvalid(form: FormGroup, controlName: string, submitted: boolean): boolean {
    return showFieldError(form.get(controlName), submitted);
  }

  getMsg(form: FormGroup, controlName: string, labels: any): string {
    return getControlErrorMessage(form.get(controlName), labels);
  }

  onSendOtp(): void {
    const cleaned = String(this.emailForm.get('email')?.value ?? '').trim().toLowerCase();
    this.emailForm.patchValue({ email: cleaned }, { emitEvent: false });
    this.emailForm.get('email')?.updateValueAndValidity();
    this.emailSubmitted.set(true);
    this.clearAlerts();

    if (this.emailForm.invalid) {
      this.emailForm.markAllAsTouched();
      return;
    }

    this.isBusy.set(true);
    this.authService.requestPasswordResetOtp(cleaned).subscribe({
      next: (res) => {
        this.isBusy.set(false);
        this.targetEmail.set(cleaned);
        this.infoMessage.set(res.message || 'If an eligible Founder account exists for this email address, a 6-digit OTP has been sent.');
        this.otpForm.reset({ otp: '' });
        this.otpSubmitted.set(false);
        this.step.set('otp');
        this.startCooldown(60);
      },
      error: (err) => {
        this.isBusy.set(false);
        this.errorMessage.set(err?.error?.message || 'Unable to send OTP right now. Please try again shortly.');
      }
    });
  }

  onResendOtp(): void {
    if (this.cooldownSeconds() > 0 || !this.targetEmail()) return;
    this.clearAlerts();
    this.isBusy.set(true);
    this.authService.requestPasswordResetOtp(this.targetEmail()).subscribe({
      next: (res) => {
        this.isBusy.set(false);
        this.infoMessage.set(res.message || 'A fresh 6-digit verification OTP has been dispatched.');
        this.startCooldown(60);
      },
      error: (err) => {
        this.isBusy.set(false);
        this.errorMessage.set(err?.error?.message || 'Please wait before requesting another OTP.');
      }
    });
  }

  onVerifyOtp(): void {
    const cleanedOtp = String(this.otpForm.get('otp')?.value ?? '').trim();
    this.otpForm.patchValue({ otp: cleanedOtp }, { emitEvent: false });
    this.otpForm.get('otp')?.updateValueAndValidity();
    this.otpSubmitted.set(true);
    this.clearAlerts();

    if (this.otpForm.invalid) {
      this.otpForm.markAllAsTouched();
      return;
    }

    this.isBusy.set(true);
    this.authService.verifyResetOtp(this.targetEmail(), cleanedOtp).subscribe({
      next: (res) => {
        this.isBusy.set(false);
        if (res.success && res.data?.resetToken) {
          this.resetToken.set(res.data.resetToken);
          this.infoMessage.set(res.data.message || 'OTP verified successfully. Please set your new password.');
          this.resetForm.reset({ newPassword: '', confirmPassword: '' });
          this.resetSubmitted.set(false);
          this.step.set('reset');
        } else {
          this.errorMessage.set(res.message || 'Unable to verify OTP.');
        }
      },
      error: (err) => {
        this.isBusy.set(false);
        this.errorMessage.set(err?.error?.message || 'Invalid or expired OTP. Please try again.');
      }
    });
  }

  onResetPassword(): void {
    this.resetSubmitted.set(true);
    this.clearAlerts();

    if (this.resetForm.invalid) {
      this.resetForm.markAllAsTouched();
      this.errorMessage.set('Please resolve the highlighted password requirements.');
      return;
    }

    const { newPassword, confirmPassword } = this.resetForm.value;
    this.isBusy.set(true);
    this.authService.resetPassword({
      email: this.targetEmail(),
      resetToken: this.resetToken(),
      newPassword,
      confirmPassword
    }).subscribe({
      next: (res) => {
        this.isBusy.set(false);
        this.resetToken.set('');
        this.infoMessage.set(res.message || 'Password reset successfully! Redirecting to login...');
        this.step.set('done');
        this.redirectTimer = setTimeout(() => {
          this.router.navigate(['/login'], { queryParams: { role: 'founder' } });
        }, 2500);
      },
      error: (err) => {
        this.isBusy.set(false);
        this.errorMessage.set(err?.error?.message || 'Unable to reset password. Please try again.');
      }
    });
  }

  changeEmail(): void {
    this.clearAlerts();
    this.infoMessage.set('');
    this.step.set('email');
  }

  private startCooldown(seconds: number): void {
    if (this.cooldownTimer) clearInterval(this.cooldownTimer);
    this.cooldownSeconds.set(seconds);
    this.cooldownTimer = setInterval(() => {
      const next = this.cooldownSeconds() - 1;
      if (next <= 0) {
        this.cooldownSeconds.set(0);
        if (this.cooldownTimer) {
          clearInterval(this.cooldownTimer);
          this.cooldownTimer = null;
        }
      } else {
        this.cooldownSeconds.set(next);
      }
    }, 1000);
  }
}
