import { Component, ChangeDetectorRef, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { BrandLogoComponent } from '../../../shared/components/brand-logo/brand-logo.component';
import { IndiaFormValidators } from '../../../core/validators/india-form.validators';
import { applyServerValidationErrors, getControlErrorMessage, showFieldError } from '../../../core/validators/form-error.util';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterModule, BrandLogoComponent],
  template: `
    <div class="auth-wrapper min-vh-100 d-flex align-items-center justify-content-center py-5 px-3">
      <div class="container" style="max-width: 660px;">

        <div class="auth-card vb-surface p-4 p-md-5 position-relative">

          <!-- Logo & Header -->
          <div class="text-center mb-4">
            <div class="d-flex justify-content-center mb-2">
              <app-brand-logo size="md" [showTagline]="false"></app-brand-logo>
            </div>
            <h1 class="h4 fw-bold text-navy mt-3 mb-1" style="letter-spacing: -0.02em;">Create Your Account</h1>
            <p class="text-slate small mb-0">Join India's premier startup capital and enterprise marketplace</p>
          </div>

          @if (successMessage) {
            <div class="alert alert-success py-2 px-3 small rounded-3 mb-3 d-flex align-items-center gap-2" role="status">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="flex-shrink-0"><polyline points="20 6 9 17 4 12"/></svg>
              <span>{{ successMessage }}</span>
            </div>
          }

          @if (errorMessage) {
            <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3 d-flex align-items-center gap-2" role="alert">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="flex-shrink-0"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
              <span>{{ errorMessage }}</span>
            </div>
          }

          <!-- Form -->
          <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" novalidate>

            <!-- 1. Role Selection -->
            <div class="mb-4">
              <label class="form-label mb-2">
                Select Your Platform Role <span class="text-danger">*</span>
              </label>
              <div class="row g-2">
                <div class="col-12 col-sm-4">
                  <button
                    type="button"
                    class="role-select-box w-100 p-3 rounded-3 d-flex flex-sm-column align-items-center justify-content-start justify-content-sm-center gap-3 gap-sm-1 text-start text-sm-center cursor-pointer h-100"
                    [class.active]="registerForm.get('role')?.value === 'FOUNDER'"
                    [attr.aria-pressed]="registerForm.get('role')?.value === 'FOUNDER'"
                    (click)="setRole('FOUNDER')">
                    <div class="role-icon-chip flex-shrink-0">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                    </div>
                    <div>
                      <div class="fw-semibold small role-title">Founder</div>
                      <div class="role-desc" style="font-size: 0.72rem;">Raise capital &amp; showcase</div>
                    </div>
                  </button>
                </div>
                <div class="col-12 col-sm-4">
                  <button
                    type="button"
                    class="role-select-box w-100 p-3 rounded-3 d-flex flex-sm-column align-items-center justify-content-start justify-content-sm-center gap-3 gap-sm-1 text-start text-sm-center cursor-pointer h-100"
                    [class.active]="registerForm.get('role')?.value === 'INVESTOR'"
                    [attr.aria-pressed]="registerForm.get('role')?.value === 'INVESTOR'"
                    (click)="setRole('INVESTOR')">
                    <div class="role-icon-chip flex-shrink-0">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 12h-4l-3 9L9 3l-3 9H2"/></svg>
                    </div>
                    <div>
                      <div class="fw-semibold small role-title">Investor</div>
                      <div class="role-desc" style="font-size: 0.72rem;">Discover &amp; fund deals</div>
                    </div>
                  </button>
                </div>
                <div class="col-12 col-sm-4">
                  <button
                    type="button"
                    class="role-select-box w-100 p-3 rounded-3 d-flex flex-sm-column align-items-center justify-content-start justify-content-sm-center gap-3 gap-sm-1 text-start text-sm-center cursor-pointer h-100"
                    [class.active]="registerForm.get('role')?.value === 'CUSTOMER'"
                    [attr.aria-pressed]="registerForm.get('role')?.value === 'CUSTOMER'"
                    (click)="setRole('CUSTOMER')">
                    <div class="role-icon-chip flex-shrink-0">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
                    </div>
                    <div>
                      <div class="fw-semibold small role-title">Customer</div>
                      <div class="role-desc" style="font-size: 0.72rem;">Enterprise procurement</div>
                    </div>
                  </button>
                </div>
              </div>
              @if (hasError('role')) {
                <div class="field-error-text text-danger small mt-1">{{ getError('role', { required: 'Please select your platform role.' }) }}</div>
              }
            </div>

            <!-- 2. Personal & Account Details -->
            <div class="row g-3 mb-4">
              <div class="col-md-6">
                <label class="form-label" for="reg-first-name">
                  First Name <span class="text-danger">*</span>
                </label>
                <input
                  id="reg-first-name"
                  type="text"
                  class="form-control"
                  placeholder="Aarav"
                  formControlName="firstName"
                  autocomplete="given-name"
                  [class.is-invalid]="hasError('firstName')" />
                @if (hasError('firstName')) {
                  <div class="invalid-feedback d-block small">{{ getError('firstName', { required: 'Please enter your first name.' }) }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label" for="reg-last-name">
                  Last Name <span class="text-danger">*</span>
                </label>
                <input
                  id="reg-last-name"
                  type="text"
                  class="form-control"
                  placeholder="Sharma"
                  formControlName="lastName"
                  autocomplete="family-name"
                  [class.is-invalid]="hasError('lastName')" />
                @if (hasError('lastName')) {
                  <div class="invalid-feedback d-block small">{{ getError('lastName', { required: 'Please enter your last name.' }) }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label" for="reg-email">
                  Email Address <span class="text-danger">*</span>
                </label>
                <input
                  id="reg-email"
                  type="email"
                  class="form-control"
                  placeholder="aarav@venture.in"
                  formControlName="email"
                  autocomplete="email"
                  [class.is-invalid]="hasError('email')" />
                @if (hasError('email')) {
                  <div class="invalid-feedback d-block small">{{ getError('email', { required: 'Please enter your email address.', email: 'Enter a valid email address.' }) }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label" for="reg-phone">
                  Indian Mobile (+91) <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <span class="input-group-text fw-semibold">+91</span>
                  <input
                    id="reg-phone"
                    type="tel"
                    class="form-control"
                    placeholder="9876543210"
                    maxlength="13"
                    formControlName="phone"
                    autocomplete="tel"
                    [class.is-invalid]="hasError('phone')" />
                </div>
                @if (hasError('phone')) {
                  <div class="invalid-feedback d-block small">{{ getError('phone', { required: 'Please enter your 10-digit mobile number.' }) }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label" for="reg-password">
                  Password <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <input
                    id="reg-password"
                    [type]="showPassword ? 'text' : 'password'"
                    class="form-control"
                    placeholder="Min 8 chars, A-Z, a-z, 0-9"
                    formControlName="password"
                    autocomplete="new-password"
                    [class.is-invalid]="hasError('password')" />
                  <button
                    type="button"
                    class="btn btn-outline-secondary px-2"
                    (click)="showPassword = !showPassword"
                    [attr.aria-label]="showPassword ? 'Hide password' : 'Show password'">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                  </button>
                </div>
                @if (hasError('password')) {
                  <div class="invalid-feedback d-block small">{{ getError('password', { required: 'Password is required.' }) }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label" for="reg-confirm-password">
                  Confirm Password <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <input
                    id="reg-confirm-password"
                    [type]="showConfirmPassword ? 'text' : 'password'"
                    class="form-control"
                    placeholder="Re-enter your password"
                    formControlName="confirmPassword"
                    autocomplete="new-password"
                    [class.is-invalid]="hasError('confirmPassword')" />
                  <button
                    type="button"
                    class="btn btn-outline-secondary px-2"
                    (click)="showConfirmPassword = !showConfirmPassword"
                    [attr.aria-label]="showConfirmPassword ? 'Hide confirmation password' : 'Show confirmation password'">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/></svg>
                  </button>
                </div>
                @if (hasError('confirmPassword')) {
                  <div class="invalid-feedback d-block small">{{ getError('confirmPassword', { required: 'Please confirm your password.' }) }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label" for="reg-company">Company / Fund Name</label>
                <input
                  id="reg-company"
                  type="text"
                  class="form-control"
                  placeholder="TechVentures India"
                  formControlName="companyOrFirmName" />
              </div>

              <div class="col-md-6">
                <label class="form-label" for="reg-state">State / UT</label>
                <select id="reg-state" class="form-select" formControlName="state">
                  <option value="">Select Indian State</option>
                  @for (s of indianStates; track s) {
                    <option [value]="s">{{ s }}</option>
                  }
                </select>
              </div>

              <div class="col-md-4">
                <label class="form-label" for="reg-city">City</label>
                <input
                  id="reg-city"
                  type="text"
                  class="form-control"
                  placeholder="e.g. Bengaluru"
                  formControlName="city" />
              </div>

              <div class="col-md-4">
                <label class="form-label" for="reg-pincode">PIN Code</label>
                <input
                  id="reg-pincode"
                  type="text"
                  class="form-control font-monospace"
                  placeholder="560001"
                  maxlength="6"
                  formControlName="pincode"
                  [class.is-invalid]="hasError('pincode')" />
                @if (hasError('pincode')) {
                  <div class="invalid-feedback d-block small">{{ getError('pincode') }}</div>
                }
              </div>

              <div class="col-md-4">
                <label class="form-label" for="reg-bio">Brief Bio</label>
                <input
                  id="reg-bio"
                  type="text"
                  class="form-control"
                  placeholder="Role or focus"
                  formControlName="bio" />
              </div>
            </div>

            <!-- Submit -->
            <button
              type="submit"
              class="btn btn-gold w-100 py-2 mb-3 d-flex align-items-center justify-content-center gap-2"
              [disabled]="isLoading">
              @if (isLoading) {
                <span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span>
                <span>Creating Account...</span>
              } @else {
                <span>Complete Registration</span>
              }
            </button>
          </form>

          <div class="text-center mt-3">
            <p class="text-slate small mb-0">
              Already have an account?
              <a routerLink="/login" class="fw-semibold text-gold text-decoration-none ms-1">Sign In</a>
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
    }
    .auth-card {
      border-radius: var(--vb-radius-lg) !important;
      box-shadow: var(--vb-shadow-md) !important;
    }
    .cursor-pointer { cursor: pointer; }
    .role-select-box {
      border: 1px solid var(--vb-border-strong);
      background-color: var(--vb-surface);
      color: var(--vb-ink);
      transition: all var(--vb-transition);
    }
    .role-icon-chip {
      width: 34px;
      height: 34px;
      border-radius: var(--vb-radius-sm);
      background: var(--vb-surface-subtle);
      color: var(--vb-ink-secondary);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      margin-bottom: 0.25rem;
    }
    .role-select-box .role-title { color: var(--vb-ink); }
    .role-select-box .role-desc { color: var(--vb-ink-secondary); }
    .role-select-box:hover {
      border-color: var(--vb-accent-bright);
      background-color: var(--vb-surface-subtle);
    }
    .role-select-box.active {
      border-color: var(--vb-accent-bright);
      background-color: var(--vb-accent-tint);
      box-shadow: 0 0 0 1px var(--vb-accent-bright);
    }
    .role-select-box.active .role-icon-chip {
      background: var(--vb-accent-bright);
      color: #FFFFFF;
    }
    .role-select-box.active .role-title {
      color: var(--vb-accent);
    }
  `]
})
export class RegisterComponent {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);
  private cdr = inject(ChangeDetectorRef);

  isLoading = false;
  submitted = false;
  showPassword = false;
  showConfirmPassword = false;
  errorMessage = '';
  successMessage = '';

  indianStates = [
    'Andhra Pradesh', 'Arunachal Pradesh', 'Assam', 'Bihar', 'Chhattisgarh', 'Goa', 'Gujarat',
    'Haryana', 'Himachal Pradesh', 'Jharkhand', 'Karnataka', 'Kerala', 'Madhya Pradesh',
    'Maharashtra', 'Manipur', 'Meghalaya', 'Mizoram', 'Nagaland', 'Odisha', 'Punjab',
    'Rajasthan', 'Sikkim', 'Tamil Nadu', 'Telangana', 'Tripura', 'Uttar Pradesh',
    'Uttarakhand', 'West Bengal', 'Delhi NCR', 'Chandigarh', 'Jammu & Kashmir', 'Ladakh'
  ];

  registerForm: FormGroup = this.fb.group(
    {
      role: ['FOUNDER', Validators.required],
      firstName: ['', [IndiaFormValidators.trimmedRequired, Validators.maxLength(100)]],
      lastName: ['', [IndiaFormValidators.trimmedRequired, Validators.maxLength(100)]],
      email: ['', [Validators.required, Validators.email]],
      phone: ['', [Validators.required, IndiaFormValidators.phone]],
      password: ['', [Validators.required, IndiaFormValidators.strongPassword]],
      confirmPassword: ['', Validators.required],
      companyOrFirmName: [''],
      state: ['Karnataka'],
      city: [''],
      pincode: ['', [IndiaFormValidators.pincode]],
      bio: ['']
    },
    { validators: IndiaFormValidators.matchField('password', 'confirmPassword') }
  );

  setRole(role: 'FOUNDER' | 'INVESTOR' | 'CUSTOMER'): void {
    this.registerForm.patchValue({ role });
    this.registerForm.get('role')?.markAsTouched();
  }

  hasError(controlName: string): boolean {
    return showFieldError(this.registerForm.get(controlName), this.submitted);
  }

  getError(controlName: string, labels: { required?: string; email?: string } = {}): string {
    return getControlErrorMessage(this.registerForm.get(controlName), labels);
  }

  onSubmit(): void {
    this.submitted = true;
    this.errorMessage = '';
    this.successMessage = '';

    if (this.registerForm.invalid) {
      this.registerForm.markAllAsTouched();
      this.errorMessage = 'Please fix the highlighted fields before completing registration.';
      this.cdr.markForCheck();
      return;
    }

    this.isLoading = true;
    const raw = this.registerForm.value;
    const payload = {
      role: raw.role,
      firstName: String(raw.firstName).trim(),
      lastName: String(raw.lastName).trim(),
      email: String(raw.email).trim().toLowerCase(),
      phone: String(raw.phone).trim(),
      password: raw.password,
      companyOrFirmName: raw.companyOrFirmName ? String(raw.companyOrFirmName).trim() : undefined,
      state: raw.state || undefined,
      city: raw.city ? String(raw.city).trim() : undefined,
      pincode: raw.pincode ? String(raw.pincode).trim() : undefined,
      bio: raw.bio ? String(raw.bio).trim() : undefined
    };

    this.authService.register(payload).subscribe({
      next: (res) => {
        this.isLoading = false;
        if (res.success) {
          this.successMessage = 'Account created successfully! Redirecting to your VentureBridge dashboard...';
          this.cdr.markForCheck();
          const dest = this.authService.getDashboardRoute();
          setTimeout(() => {
            this.router.navigate([dest]);
          }, 700);
        } else {
          this.errorMessage = res.message || 'Registration failed. Please check your details.';
          this.cdr.markForCheck();
        }
      },
      error: (err) => {
        this.isLoading = false;
        this.errorMessage = applyServerValidationErrors(this.registerForm, err, {
          phoneNumber: 'phone',
          companyName: 'companyOrFirmName',
          primaryRole: 'role'
        });
        this.cdr.markForCheck();
      }
    });
  }
}
