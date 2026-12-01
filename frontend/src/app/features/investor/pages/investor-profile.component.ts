import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { IndiaFormValidators } from '../../../core/validators/india-form.validators';
import { applyServerValidationErrors, getControlErrorMessage, showFieldError } from '../../../core/validators/form-error.util';
import { AccountNameCardComponent } from '../../../shared/components/account-name-card/account-name-card.component';

@Component({
  selector: 'app-investor-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, AccountNameCardComponent],
  template: `
    <div class="investor-profile-page">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Institutional Investor Profile</h3>
          <p class="text-slate small mb-0">Manage your name, firm credentials, SEBI registration, GSTIN, and principal contact details</p>
        </div>
        <div class="mt-3 mt-md-0">
          @if (saveSuccess()) {
            <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2">
              ✓ Profile Updated Successfully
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
          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white">
            <h5 class="fw-bold text-navy mb-4">Firm & Institutional Identity</h5>

            <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" novalidate>
              <div class="row g-3 mb-3">
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">
                    Investment Firm / Syndicate Name <span class="text-danger">*</span>
                  </label>
                  <input type="text" class="form-control rounded-3" formControlName="firmName" placeholder="e.g. Bharat Horizon Capital" [class.is-invalid]="hasError('firmName')" />
                  @if (hasError('firmName')) {
                    <div class="invalid-feedback d-block small">{{ getError('firmName', { required: 'Please enter your firm or syndicate name.' }) }}</div>
                  }
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Firm Website</label>
                  <input type="url" class="form-control rounded-3" formControlName="firmWebsite" placeholder="https://bharathorizon.in" [class.is-invalid]="hasError('firmWebsite')" />
                  @if (hasError('firmWebsite')) {
                    <div class="invalid-feedback d-block small">{{ getError('firmWebsite') }}</div>
                  }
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
                  <label class="form-label small fw-semibold text-navy">Assets Under Management (AUM in INR)</label>
                  <input type="number" class="form-control rounded-3" formControlName="aum" placeholder="e.g. 500000000" min="0" [class.is-invalid]="hasError('aum')" />
                  @if (hasError('aum')) {
                    <div class="invalid-feedback d-block small">{{ getError('aum', { min: 'AUM must be 0 or greater.' }) }}</div>
                  }
                </div>
              </div>

              <div class="row g-3 mb-4">
                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">State / UT</label>
                  <select class="form-select rounded-3" formControlName="state">
                    <option value="">Select State</option>
                    <option value="Karnataka">Karnataka</option>
                    <option value="Maharashtra">Maharashtra</option>
                    <option value="Delhi">Delhi NCR</option>
                    <option value="Telangana">Telangana</option>
                    <option value="Tamil Nadu">Tamil Nadu</option>
                    <option value="Gujarat">Gujarat</option>
                  </select>
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">City</label>
                  <input type="text" class="form-control rounded-3" formControlName="city" placeholder="e.g. Bengaluru" />
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">Pincode (6 Digits)</label>
                  <input type="text" class="form-control rounded-3 font-monospace" formControlName="pincode" placeholder="560001" maxlength="6" [class.is-invalid]="hasError('pincode')" />
                  @if (hasError('pincode')) {
                    <div class="invalid-feedback d-block small">{{ getError('pincode') }}</div>
                  }
                </div>
              </div>

              <div class="mb-4">
                <label class="form-label small fw-semibold text-navy">Investment Philosophy & Firm Bio</label>
                <textarea rows="4" class="form-control rounded-3" formControlName="bio" placeholder="Describe your fund's core thesis, typical check size, value-add to founders, and notable portfolio investments..."></textarea>
              </div>

              <div class="d-flex justify-content-end">
                <button type="submit" class="btn btn-gold rounded-pill px-5 py-2 fw-semibold" [disabled]="isSaving()">
                  {{ isSaving() ? 'Saving Profile...' : 'Save Profile Changes' }}
                </button>
              </div>
            </form>
          </div>
        </div>

        <!-- Sidebar Info Card -->
        <div class="col-lg-4">
          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white">
            <h6 class="fw-bold text-navy mb-3">Accredited Investor Badge</h6>
            <div class="p-3 bg-light rounded-3 mb-3 text-center">
              <div class="fs-1 mb-2">🏛️</div>
              <div class="fw-bold text-navy">{{ profileForm.get('firmName')?.value || 'Institutional Fund' }}</div>
              <small class="text-success fw-semibold">✓ SEBI / AIF Regulated Tier</small>
            </div>
            <p class="text-slate small mb-0">
              Your verified accreditation status allows access to confidential startup financials, cap tables, and direct pitch requests.
            </p>
          </div>
        </div>
      </div>
    </div>
  `
})
export class InvestorProfileComponent implements OnInit {
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  authService = inject(AuthService);

  isSaving = signal(false);
  saveSuccess = signal(false);
  saveError = signal<string | null>(null);
  submitted = false;

  profileForm: FormGroup = this.fb.group({
    firmName: ['', [IndiaFormValidators.trimmedRequired]],
    firmWebsite: ['', [IndiaFormValidators.optionalUrl]],
    gstin: ['', [IndiaFormValidators.gstin]],
    aum: [0, [Validators.min(0)]],
    state: [''],
    city: [''],
    pincode: ['', [IndiaFormValidators.pincode]],
    bio: ['']
  });

  ngOnInit(): void {
    this.http.get<any>(`${environment.apiUrl}/investor/profile`).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.profileForm.patchValue({
            firmName: res.data.firmName || '',
            firmWebsite: res.data.firmWebsite || '',
            gstin: res.data.gstin || '',
            aum: res.data.aum ?? 0,
            state: res.data.state || '',
            city: res.data.city || '',
            pincode: res.data.pincode || '',
            bio: res.data.bio || ''
          });
        }
      }
    });
  }

  hasError(name: string): boolean {
    return showFieldError(this.profileForm.get(name), this.submitted);
  }

  getError(name: string, labels: { required?: string; min?: string } = {}): string {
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
      firmName: String(raw.firmName).trim(),
      firmWebsite: raw.firmWebsite ? String(raw.firmWebsite).trim() : null,
      gstin: raw.gstin ? String(raw.gstin).trim().toUpperCase() : null,
      aum: raw.aum ?? 0,
      state: raw.state || null,
      city: raw.city ? String(raw.city).trim() : null,
      pincode: raw.pincode ? String(raw.pincode).trim() : null,
      bio: raw.bio ? String(raw.bio).trim() : null
    };

    this.http.put<any>(`${environment.apiUrl}/investor/profile`, payload).subscribe({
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
