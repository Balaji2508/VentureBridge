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
    <div class="auth-wrapper min-vh-100 d-flex align-items-center justify-content-center py-5">
      <div class="container" style="max-width: 660px;">

        <div class="card border-0 shadow-lg rounded-5 p-4 p-md-5 auth-card position-relative">

          <!-- Logo & Header -->
          <div class="text-center mb-4">
            <app-brand-logo size="lg" [showTagline]="false"></app-brand-logo>
            <h3 class="fw-bold text-navy mt-3 mb-1">Create Your Account</h3>
            <p class="text-slate small mb-0">Join India's premier startup opportunity network</p>
          </div>

          @if (successMessage) {
            <div class="alert alert-success py-3 px-3 small rounded-3 mb-3 d-flex align-items-center gap-2" role="status">
              <span>✓</span>
              <span>{{ successMessage }}</span>
            </div>
          }

          @if (errorMessage) {
            <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3 d-flex align-items-center gap-2" role="alert">
              <span>⚠️</span>
              <span>{{ errorMessage }}</span>
            </div>
          }

          <!-- Form -->
          <form [formGroup]="registerForm" (ngSubmit)="onSubmit()" novalidate>

            <!-- 1. Role Selection -->
            <div class="mb-4">
              <label class="form-label small fw-semibold text-navy mb-2">
                Select Your Platform Role <span class="text-danger">*</span>
              </label>
              <div class="row g-2">
                <div class="col-12 col-sm-4">
                  <button
                    type="button"
                    class="role-select-box w-100 p-2 p-sm-3 rounded-4 border d-flex flex-sm-column align-items-center justify-content-start justify-content-sm-center gap-3 gap-sm-0 text-start text-sm-center cursor-pointer transition-all h-100"
                    [class.active]="registerForm.get('role')?.value === 'FOUNDER'"
                    [attr.aria-pressed]="registerForm.get('role')?.value === 'FOUNDER'"
                    (click)="setRole('FOUNDER')">
                    <div class="fs-4 mb-0 mb-sm-1 flex-shrink-0">🚀</div>
                    <div>
                      <div class="fw-bold small role-title">Founder</div>
                      <div class="role-desc" style="font-size: 0.7rem;">Raise capital &amp; showcase</div>
                    </div>
                  </button>
                </div>
                <div class="col-12 col-sm-4">
                  <button
                    type="button"
                    class="role-select-box w-100 p-2 p-sm-3 rounded-4 border d-flex flex-sm-column align-items-center justify-content-start justify-content-sm-center gap-3 gap-sm-0 text-start text-sm-center cursor-pointer transition-all h-100"
                    [class.active]="registerForm.get('role')?.value === 'INVESTOR'"
                    [attr.aria-pressed]="registerForm.get('role')?.value === 'INVESTOR'"
                    (click)="setRole('INVESTOR')">
                    <div class="fs-4 mb-0 mb-sm-1 flex-shrink-0">💼</div>
                    <div>
                      <div class="fw-bold small role-title">Investor</div>
                      <div class="role-desc" style="font-size: 0.7rem;">Discover &amp; fund deals</div>
                    </div>
                  </button>
                </div>
                <div class="col-12 col-sm-4">
                  <button
                    type="button"
                    class="role-select-box w-100 p-2 p-sm-3 rounded-4 border d-flex flex-sm-column align-items-center justify-content-start justify-content-sm-center gap-3 gap-sm-0 text-start text-sm-center cursor-pointer transition-all h-100"
                    [class.active]="registerForm.get('role')?.value === 'CUSTOMER'"
                    [attr.aria-pressed]="registerForm.get('role')?.value === 'CUSTOMER'"
                    (click)="setRole('CUSTOMER')">
                    <div class="fs-4 mb-0 mb-sm-1 flex-shrink-0">🛒</div>
                    <div>
                      <div class="fw-bold small role-title">Customer</div>
                      <div class="role-desc" style="font-size: 0.7rem;">Enterprise procurement</div>
                    </div>
                  </button>
                </div>
              </div>
              @if (hasError('role')) {
                <div class="field-error-text text-danger small mt-1">{{ getError('role', { required: 'Please select your platform role.' }) }}</div>
              }
            </div>

            <!-- 2. Personal & Account Details -->
            <div class="row g-3 mb-3">
              <div class="col-md-6">
                <label class="form-label small fw-semibold text-navy" for="reg-first-name">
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
                <label class="form-label small fw-semibold text-navy" for="reg-last-name">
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
                <label class="form-label small fw-semibold text-navy" for="reg-email">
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
                <label class="form-label small fw-semibold text-navy" for="reg-phone">
                  Indian Mobile Number (+91) <span class="text-danger">*</span>
                </label>
                <div class="input-group">
                  <span class="input-group-text fw-semibold small">+91</span>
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
                <label class="form-label small fw-semibold text-navy" for="reg-password">
                  Password <span class="text-danger">*</span>
                </label>
                <input
                  id="reg-password"
                  type="password"
                  class="form-control"
                  placeholder="Min 8 chars, A-Z, a-z, 0-9"
                  formControlName="password"
                  autocomplete="new-password"
                  [class.is-invalid]="hasError('password')" />
                @if (hasError('password')) {
                  <div class="invalid-feedback d-block small">{{ getError('password', { required: 'Password is required.' }) }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label small fw-semibold text-navy" for="reg-confirm-password">
                  Confirm Password <span class="text-danger">*</span>
                </label>
                <input
                  id="reg-confirm-password"
                  type="password"
                  class="form-control"
                  placeholder="Re-enter your password"
                  formControlName="confirmPassword"
                  autocomplete="new-password"
                  [class.is-invalid]="hasError('confirmPassword')" />
                @if (hasError('confirmPassword')) {
                  <div class="invalid-feedback d-block small">{{ getError('confirmPassword', { required: 'Please confirm your password.' }) }}</div>
                }
              </div>

              <div class="col-md-6">
                <label class="form-label small fw-semibold text-navy" for="reg-company">Company / Fund Name</label>
                <input
                  id="reg-company"
                  type="text"
                  class="form-control"
                  placeholder="TechVentures India"
                  formControlName="companyOrFirmName" />
              </div>

              <div class="col-md-6">
                <label class="form-label small fw-semibold text-navy" for="reg-state">State / UT</label>
                <select id="reg-state" class="form-select" formControlName="state">
                  <option value="">Select Indian State</option>
                  @for (s of indianStates; track s) {
                    <option [value]="s">{{ s }}</option>
                  }
                </select>
              </div>

              <div class="col-md-4">
                <label class="form-label small fw-semibold text-navy" for="reg-city">City</label>
                <input
                  id="reg-city"
                  type="text"
                  class="form-control"
                  placeholder="e.g. Bengaluru"
                  formControlName="city" />
              </div>

              <div class="col-md-4">
                <label class="form-label small fw-semibold text-navy" for="reg-pincode">PIN Code</label>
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
                <label class="form-label small fw-semibold text-navy" for="reg-bio">Brief Bio</label>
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
              class="btn btn-gold w-100 py-3 rounded-pill fw-semibold shadow-sm mb-3 mt-2 d-flex align-items-center justify-content-center gap-2"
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
      background: var(--color-bg-secondary);
      transition: background 0.3s ease;
    }
    .auth-card {
      background-color: var(--color-card-primary);
      border: 1px solid var(--border-color) !important;
      color: var(--color-text-primary);
      transition: all 0.3s ease;
    }
    .cursor-pointer {
      cursor: pointer;
    }
    .role-select-box {
      border: 1.5px solid var(--border-color) !important;
      background-color: var(--color-card-primary);
      color: var(--color-text-primary);
      transition: all 0.2s ease;
    }
    .role-select-box .role-title {
      color: var(--color-text-primary);
    }
    .role-select-box .role-desc {
      color: var(--color-text-secondary);
    }
    .role-select-box:hover {
      border-color: var(--color-gold) !important;
      background-color: var(--color-bg-secondary);
    }
    .role-select-box.active {
      border-color: var(--color-gold) !important;
      background-color: rgba(197, 138, 40, 0.14) !important;
      box-shadow: 0 4px 12px rgba(197, 138, 40, 0.18);
    }
    .role-select-box.active .role-title {
      color: var(--color-gold-dark);
    }
    :host-context([data-theme="dark"]) .auth-wrapper,
    :host-context(.dark-theme) .auth-wrapper {
      background: radial-gradient(circle at 50% 30%, #171F30 0%, #101522 100%) !important;
    }
    :host-context([data-theme="dark"]) .role-select-box,
    :host-context(.dark-theme) .role-select-box {
      background-color: #171F30 !important;
      border-color: #344155 !important;
    }
    :host-context([data-theme="dark"]) .role-select-box .role-title,
    :host-context(.dark-theme) .role-select-box .role-title {
      color: #F5F7FA !important;
    }
    :host-context([data-theme="dark"]) .role-select-box .role-desc,
    :host-context(.dark-theme) .role-select-box .role-desc {
      color: #AAB5C5 !important;
    }
    :host-context([data-theme="dark"]) .role-select-box:hover,
    :host-context(.dark-theme) .role-select-box:hover {
      background-color: #222E42 !important;
      border-color: #E9B85F !important;
    }
    :host-context([data-theme="dark"]) .role-select-box.active,
    :host-context(.dark-theme) .role-select-box.active {
      background-color: rgba(233, 184, 95, 0.18) !important;
      border-color: #E9B85F !important;
    }
    :host-context([data-theme="dark"]) .role-select-box.active .role-title,
    :host-context(.dark-theme) .role-select-box.active .role-title {
      color: #E9B85F !important;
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
