import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { IndiaFormValidators } from '../../../core/validators/india-form.validators';
import { applyServerValidationErrors, getControlErrorMessage, showFieldError } from '../../../core/validators/form-error.util';
import { AccountNameCardComponent } from '../../../shared/components/account-name-card/account-name-card.component';

@Component({
  selector: 'app-customer-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, AccountNameCardComponent],
  template: `
    <div class="customer-profile-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Buyer Identity</span>
          <h1 class="vb-page-title">Enterprise Procurement Profile</h1>
          <p class="vb-page-subtitle">Manage your display name, organization credentials, corporate GSTIN, and procurement criteria</p>
        </div>
        <div>
          @if (saveSuccess()) {
            <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2 d-inline-flex align-items-center gap-1">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
              Profile Saved Successfully
            </span>
          }
        </div>
      </div>

      @if (saveError()) {
        <div class="alert alert-danger rounded-3 small py-2 mb-4">{{ saveError() }}</div>
      }

      <app-account-name-card></app-account-name-card>

      <div class="row g-4">
        <div class="col-lg-8">
          <div class="vb-surface p-4">
            <h5 class="fw-semibold text-navy mb-4">Company &amp; Buyer Information</h5>

            <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" novalidate>
              <div class="row g-3 mb-3">
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">
                    Company / Organization Name <span class="text-danger">*</span>
                  </label>
                  <input type="text" class="form-control rounded-3" formControlName="companyName" placeholder="e.g. Tata Consultancy / InfoEdge" [class.is-invalid]="hasError('companyName')" />
                  @if (hasError('companyName')) {
                    <div class="invalid-feedback d-block small">{{ getError('companyName', { required: 'Please enter your company or organization name.' }) }}</div>
                  }
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Your Job Title</label>
                  <input type="text" class="form-control rounded-3" formControlName="jobTitle" placeholder="e.g. VP Engineering / Head of Procurement" />
                </div>
              </div>

              <div class="row g-3 mb-3">
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Corporate GSTIN (15 Digits)</label>
                  <input type="text" class="form-control rounded-3 font-monospace text-uppercase" formControlName="gstin" placeholder="29AAAAA0000A1Z5" maxlength="15" [class.is-invalid]="hasError('gstin')" />
                  @if (hasError('gstin')) {
                    <div class="invalid-feedback d-block small">{{ getError('gstin') }}</div>
                  }
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Organization Size</label>
                  <select class="form-select rounded-3" formControlName="companySize">
                    <option value="1-50 Employees">1-50 Employees</option>
                    <option value="51-200 Employees">51-200 Employees</option>
                    <option value="201-1000 Employees">201-1000 Employees</option>
                    <option value="1000+ Enterprise">1000+ Enterprise</option>
                  </select>
                </div>
              </div>

              <div class="row g-3 mb-4">
                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">State / UT</label>
                  <select class="form-select rounded-3" formControlName="state">
                    <option value="">Select State</option>
                    <option value="Maharashtra">Maharashtra</option>
                    <option value="Karnataka">Karnataka</option>
                    <option value="Delhi">Delhi NCR</option>
                    <option value="Telangana">Telangana</option>
                    <option value="Tamil Nadu">Tamil Nadu</option>
                    <option value="Haryana">Haryana</option>
                  </select>
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">City</label>
                  <input type="text" class="form-control rounded-3" formControlName="city" placeholder="e.g. Mumbai" />
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">Pincode (6 Digits)</label>
                  <input type="text" class="form-control rounded-3 font-monospace" formControlName="pincode" placeholder="400001" maxlength="6" [class.is-invalid]="hasError('pincode')" />
                  @if (hasError('pincode')) {
                    <div class="invalid-feedback d-block small">{{ getError('pincode') }}</div>
                  }
                </div>
              </div>

              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy">Primary Procurement Interests</label>
                <input type="text" class="form-control rounded-3" formControlName="procurementInterests" placeholder="e.g. Cloud Security, HR Automation, API Billing, Logistics" />
              </div>

              <div class="mb-4">
                <label class="form-label small fw-semibold text-navy">Enterprise Description & Purchasing Mandate</label>
                <textarea rows="3" class="form-control rounded-3" formControlName="bio" placeholder="Describe your team's software stack requirements and evaluation process..."></textarea>
              </div>

              <div class="d-flex justify-content-end">
                <button type="submit" class="btn btn-gold rounded-pill px-5 py-2 fw-semibold" [disabled]="isSaving()">
                  {{ isSaving() ? 'Saving...' : 'Update Enterprise Profile' }}
                </button>
              </div>
            </form>
          </div>
        </div>

        <div class="col-lg-4">
          <div class="vb-surface p-4">
            <h6 class="fw-semibold text-navy mb-3">Enterprise Buyer Tier</h6>
            <div class="p-3 vb-subtle-card rounded-3 mb-3 text-center">
              <div class="vb-kpi-icon vb-kpi-icon-gold mx-auto mb-2">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"></path><path d="M5 21V7l8-4v18"></path><path d="M19 21V11l-6-4"></path></svg>
              </div>
              <div class="fw-semibold text-navy">{{ profileForm.get('companyName')?.value || 'Enterprise Partner' }}</div>
              <small class="text-gold fw-medium">Direct Vendor Connect</small>
            </div>
            <p class="text-slate small mb-0">
              Your profile enables rapid demo scheduling, custom price quotes, and direct SLA agreements with verified startup founders.
            </p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class CustomerProfileComponent implements OnInit {
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  authService = inject(AuthService);

  isSaving = signal(false);
  saveSuccess = signal(false);
  saveError = signal<string | null>(null);
  submitted = false;

  profileForm: FormGroup = this.fb.group({
    companyName: ['', [IndiaFormValidators.trimmedRequired]],
    jobTitle: [''],
    gstin: ['', [IndiaFormValidators.gstin]],
    companySize: ['1000+ Enterprise'],
    state: [''],
    city: [''],
    pincode: ['', [IndiaFormValidators.pincode]],
    procurementInterests: [''],
    bio: ['']
  });

  ngOnInit(): void {
    this.http.get<any>(`${environment.apiUrl}/customer/profile`).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const d = res.data;
          this.profileForm.patchValue({
            companyName: d.companyName || '',
            jobTitle: d.jobTitle || '',
            gstin: d.gstin || '',
            companySize: d.companySize || '1000+ Enterprise',
            state: d.state || '',
            city: d.city || '',
            pincode: d.pincode || '',
            procurementInterests: d.procurementInterests || '',
            bio: d.bio || ''
          });
        }
      }
    });
  }

  hasError(name: string): boolean {
    return showFieldError(this.profileForm.get(name), this.submitted);
  }

  getError(name: string, labels: { required?: string } = {}): string {
    return getControlErrorMessage(this.profileForm.get(name), labels);
  }

  saveProfile(): void {
    this.submitted = true;
    this.saveSuccess.set(false);
    this.saveError.set(null);

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.saveError.set('Please fix the highlighted fields before saving.');
      return;
    }

    this.isSaving.set(true);
    const raw = this.profileForm.value;
    const payload = {
      companyName: String(raw.companyName).trim(),
      jobTitle: raw.jobTitle ? String(raw.jobTitle).trim() : null,
      gstin: raw.gstin ? String(raw.gstin).trim().toUpperCase() : null,
      companySize: raw.companySize || null,
      state: raw.state || null,
      city: raw.city ? String(raw.city).trim() : null,
      pincode: raw.pincode ? String(raw.pincode).trim() : null,
      procurementInterests: raw.procurementInterests ? String(raw.procurementInterests).trim() : null,
      bio: raw.bio ? String(raw.bio).trim() : null
    };

    this.http.put<any>(`${environment.apiUrl}/customer/profile`, payload).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.saveSuccess.set(true);
        setTimeout(() => this.saveSuccess.set(false), 3000);
      },
      error: (err) => {
        this.isSaving.set(false);
        this.saveError.set(applyServerValidationErrors(this.profileForm, err));
      }
    });
  }
}
