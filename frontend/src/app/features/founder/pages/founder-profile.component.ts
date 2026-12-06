import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { IndiaFormValidators } from '../../../core/validators/india-form.validators';
import { applyServerValidationErrors, getControlErrorMessage, showFieldError } from '../../../core/validators/form-error.util';
import { AccountNameCardComponent } from '../../../shared/components/account-name-card/account-name-card.component';

@Component({
  selector: 'app-founder-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, AccountNameCardComponent],
  template: `
    <div class="founder-profile-page">
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Account Settings</div>
          <h1 class="vb-page-title">Founder Profile &amp; Settings</h1>
          <p class="vb-page-subtitle">Update your display name, founder credentials, location, and statutory business details</p>
        </div>
      </div>

      <div style="max-width: 820px;">
        <app-account-name-card></app-account-name-card>
      </div>

      <div class="vb-surface p-4 p-md-5" style="max-width: 820px;">
        @if (saveSuccess) {
          <div class="alert alert-success border rounded-3 small py-2 mb-4 d-flex align-items-center gap-2">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
            <span>Founder profile details updated successfully.</span>
          </div>
        }
        @if (saveError) {
          <div class="alert alert-danger rounded-3 small py-2 mb-4">
            {{ saveError }}
          </div>
        }

        <form [formGroup]="profileForm" (ngSubmit)="onSave()" novalidate>
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label small fw-semibold text-navy">Registered Email</label>
              <input type="email" class="form-control" [value]="authService.currentUser()?.email" disabled />
            </div>

            <div class="col-md-6">
              <label class="form-label small fw-semibold text-navy">Indian Mobile (+91)</label>
              <input type="tel" class="form-control" [value]="authService.currentUser()?.phone || authService.currentUser()?.phoneNumber || '+91 98450 12345'" disabled />
            </div>
            <div class="col-12">
              <label class="form-label small fw-semibold text-navy">LinkedIn URL</label>
              <input type="url" class="form-control" formControlName="linkedinUrl" placeholder="https://linkedin.com/in/founder" [class.is-invalid]="hasError('linkedinUrl')" />
              @if (hasError('linkedinUrl')) {
                <div class="invalid-feedback d-block small">{{ getError('linkedinUrl') }}</div>
              }
            </div>

            <div class="col-md-4">
              <label class="form-label small fw-semibold text-navy">State / UT</label>
              <input type="text" class="form-control" formControlName="state" placeholder="Karnataka" />
            </div>
            <div class="col-md-4">
              <label class="form-label small fw-semibold text-navy">City</label>
              <input type="text" class="form-control" formControlName="city" placeholder="Bengaluru" />
            </div>
            <div class="col-md-4">
              <label class="form-label small fw-semibold text-navy">PIN Code (6 Digits)</label>
              <input type="text" class="form-control font-monospace" formControlName="pincode" placeholder="560001" maxlength="6" [class.is-invalid]="hasError('pincode')" />
              @if (hasError('pincode')) {
                <div class="invalid-feedback d-block small">{{ getError('pincode') }}</div>
              }
            </div>

            <div class="col-md-6">
              <label class="form-label small fw-semibold text-navy">Experience (Years)</label>
              <input type="number" class="form-control" formControlName="experienceYears" placeholder="8" min="0" [class.is-invalid]="hasError('experienceYears')" />
              @if (hasError('experienceYears')) {
                <div class="invalid-feedback d-block small">{{ getError('experienceYears', { min: 'Experience cannot be negative.' }) }}</div>
              }
            </div>
            <div class="col-md-6">
              <label class="form-label small fw-semibold text-navy">Founder GSTIN</label>
              <input type="text" class="form-control text-uppercase font-monospace" formControlName="gstin" placeholder="29ABCDE1234F1Z5" maxlength="15" [class.is-invalid]="hasError('gstin')" />
              @if (hasError('gstin')) {
                <div class="invalid-feedback d-block small">{{ getError('gstin') }}</div>
              }
            </div>

            <div class="col-12">
              <label class="form-label small fw-semibold text-navy">Executive Bio</label>
              <textarea class="form-control" rows="3" formControlName="bio" placeholder="Founder building AI B2B systems for Indian enterprise..."></textarea>
            </div>
          </div>

          <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
            <button type="submit" class="btn btn-gold py-2 px-4" [disabled]="isSaving">
              {{ isSaving ? 'Saving Changes...' : 'Save Profile Changes' }}
            </button>
          </div>
        </form>
      </div>
    </div>
  `
})
export class FounderProfileComponent implements OnInit {
  private fb = inject(FormBuilder);
  private http = inject(HttpClient);
  authService = inject(AuthService);

  isSaving = false;
  submitted = false;
  saveSuccess = false;
  saveError = '';

  profileForm: FormGroup = this.fb.group({
    linkedinUrl: ['', [IndiaFormValidators.optionalUrl]],
    location: [''],
    state: [''],
    city: [''],
    pincode: ['', [IndiaFormValidators.pincode]],
    gstin: ['', [IndiaFormValidators.gstin]],
    experienceYears: [0, [Validators.min(0)]],
    bio: ['']
  });

  ngOnInit(): void {
    this.http.get<any>(`${environment.apiUrl}/founder/profile`).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.profileForm.patchValue(res.data);
        }
      }
    });
  }

  hasError(name: string): boolean {
    return showFieldError(this.profileForm.get(name), this.submitted);
  }

  getError(name: string, labels: { min?: string } = {}): string {
    return getControlErrorMessage(this.profileForm.get(name), labels);
  }

  onSave(): void {
    this.submitted = true;
    this.saveSuccess = false;
    this.saveError = '';

    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      this.saveError = 'Please fix the highlighted fields before saving.';
      return;
    }

    this.isSaving = true;
    const raw = this.profileForm.value;
    const payload = {
      ...raw,
      gstin: raw.gstin ? String(raw.gstin).trim().toUpperCase() : null,
      pincode: raw.pincode ? String(raw.pincode).trim() : null
    };

    this.http.put<any>(`${environment.apiUrl}/founder/profile`, payload).subscribe({
      next: () => {
        this.isSaving = false;
        this.saveSuccess = true;
        setTimeout(() => this.saveSuccess = false, 3000);
      },
      error: (err) => {
        this.isSaving = false;
        this.saveError = applyServerValidationErrors(this.profileForm, err);
      }
    });
  }
}
