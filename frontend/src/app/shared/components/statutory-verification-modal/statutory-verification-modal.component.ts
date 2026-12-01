import { Component, EventEmitter, Input, OnInit, Output, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { StartupService } from '../../../core/services/startup.service';
import { Startup } from '../../../core/models/startup.models';
import { IndiaFormValidators } from '../../../core/validators/india-form.validators';
import { applyServerValidationErrors, getControlErrorMessage, showFieldError } from '../../../core/validators/form-error.util';

@Component({
  selector: 'app-statutory-verification-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="vb-modal-overlay">
      <div class="vb-modal-container p-4">

        <!-- Header -->
        <div class="d-flex align-items-center justify-content-between pb-3 border-bottom mb-4">
          <div class="d-flex align-items-center gap-2">
            <div class="badge-gold-subtle p-2 rounded-circle">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#C58A28" stroke-width="2">
                <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                <path d="m9 12 2 2 4-4"></path>
              </svg>
            </div>
            <div>
              <h5 class="fw-bold text-navy mb-0">Statutory Verification</h5>
              <span class="text-slate small">{{ startup.name }}</span>
            </div>
          </div>
          <button type="button" class="btn-close" (click)="close.emit()" aria-label="Close"></button>
        </div>

        <!-- Compliance Notice -->
        <div class="alert alert-warning py-2 px-3 small border-0 rounded-3 mb-4 d-flex align-items-start gap-2">
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="mt-1 flex-shrink-0">
            <circle cx="12" cy="12" r="10"></circle>
            <line x1="12" y1="8" x2="12" y2="12"></line>
            <line x1="12" y1="16" x2="12.01" y2="16"></line>
          </svg>
          <div>
            <strong>Mandatory Indian Statutory Compliance:</strong> To protect investors and ensure regulatory governance, all startups must be verified before publishing fundraising terms or becoming publicly discoverable.
          </div>
        </div>

        @if (errorMessage) {
          <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3">{{ errorMessage }}</div>
        }

        <!-- Verification Form -->
        <form [formGroup]="verificationForm" (ngSubmit)="onSubmit()" novalidate>
          <div class="row g-3">

            <!-- Entity Type -->
            <div class="col-md-6">
              <label class="form-label small fw-semibold text-navy">
                Legal Entity Type <span class="text-danger">*</span>
              </label>
              <select
                class="form-select"
                formControlName="entityType"
                (change)="onEntityTypeChange()"
                [class.is-invalid]="hasError('entityType')">
                <option value="Private Limited Company">Private Limited Company (Pvt Ltd)</option>
                <option value="Limited Liability Partnership">Limited Liability Partnership (LLP)</option>
                <option value="Registered Partnership">Registered Partnership</option>
                <option value="Sole Proprietorship">Sole Proprietorship</option>
                <option value="One Person Company">One Person Company (OPC)</option>
              </select>
              @if (hasError('entityType')) {
                <div class="invalid-feedback d-block small">{{ getError('entityType', { required: 'Please select a legal entity type.' }) }}</div>
              }
            </div>

            <!-- CIN / LLPIN -->
            <div class="col-md-6">
              <label class="form-label small fw-semibold text-navy">
                CIN / LLPIN (MCA) @if (isCinRequired()) { <span class="text-danger">*</span> }
                <a href="https://www.mca.gov.in/content/mca/global/en/home.html" target="_blank" class="text-decoration-none text-gold small ms-1" style="font-size: 0.75rem;">Check MCA ↗</a>
              </label>
              <input
                type="text"
                class="form-control text-uppercase"
                placeholder="e.g. U72900KA2024PTC184920"
                formControlName="cinLlpin"
                [class.is-invalid]="hasError('cinLlpin')">
              @if (hasError('cinLlpin')) {
                <div class="invalid-feedback d-block small">{{ getError('cinLlpin', { required: 'CIN / LLPIN is required for Private Limited, LLP, and OPC entities.' }) }}</div>
              } @else {
                <div class="form-text" style="font-size: 0.72rem;">21-char CIN for Pvt Ltd/OPC or 8-char LLPIN for LLPs</div>
              }
            </div>

            <!-- Company PAN -->
            <div class="col-md-6">
              <label class="form-label small fw-semibold text-navy">
                Company PAN (Income Tax) <span class="text-danger">*</span>
              </label>
              <input
                type="text"
                class="form-control text-uppercase"
                placeholder="e.g. AABCN1234F"
                maxlength="10"
                formControlName="companyPan"
                [class.is-invalid]="hasError('companyPan')">
              @if (hasError('companyPan')) {
                <div class="invalid-feedback d-block small">{{ getError('companyPan', { required: 'Please enter the 10-character Company PAN.' }) }}</div>
              } @else {
                <div class="form-text" style="font-size: 0.72rem;">10-character alphanumeric PAN issued to business entity</div>
              }
            </div>

            <!-- Incorporation Date -->
            <div class="col-md-6">
              <label class="form-label small fw-semibold text-navy">Date of Incorporation</label>
              <input
                type="date"
                class="form-control"
                [max]="todayStr"
                formControlName="incorporationDate"
                [class.is-invalid]="hasError('incorporationDate')">
              @if (hasError('incorporationDate')) {
                <div class="invalid-feedback d-block small">{{ getError('incorporationDate') }}</div>
              }
            </div>

            <!-- DPIIT Recognition Number -->
            <div class="col-md-6">
              <label class="form-label small fw-semibold text-navy">
                DPIIT Recognition Number
                <a href="https://www.startupindia.gov.in/" target="_blank" class="text-decoration-none text-gold small ms-1" style="font-size: 0.75rem;">Startup India ↗</a>
              </label>
              <input
                type="text"
                class="form-control text-uppercase"
                placeholder="e.g. DIPP104829"
                formControlName="dpiitRecognitionNumber">
              <div class="form-text" style="font-size: 0.72rem;">Optional: If recognized under Startup India scheme</div>
            </div>

            <!-- Registered Address -->
            <div class="col-12">
              <label class="form-label small fw-semibold text-navy">
                Registered Office Address <span class="text-danger">*</span>
              </label>
              <textarea
                class="form-control"
                rows="2"
                placeholder="Complete official address as registered with MCA"
                formControlName="registeredAddress"
                [class.is-invalid]="hasError('registeredAddress')"></textarea>
              @if (hasError('registeredAddress')) {
                <div class="invalid-feedback d-block small">{{ getError('registeredAddress', { required: 'Please enter the registered office address.' }) }}</div>
              }
            </div>

            <!-- Statutory Document Uploads Section -->
            <div class="col-12 mt-3 pt-3 border-top">
              <h6 class="fw-bold text-navy mb-1">Attach Verification Documents (PDF / PNG / JPG, max 10MB)</h6>
              <p class="text-slate small mb-3">Upload official Registrar of Companies, Income Tax PAN, or DPIIT certificate files for compliance audit.</p>

              @if (fileUploadError) {
                <div class="alert alert-danger py-1 px-3 small rounded-3 mb-3">{{ fileUploadError }}</div>
              }

              <div class="row g-3">
                <!-- Certificate of Incorporation -->
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">
                    Certificate of Incorporation (ROC)
                    @if (incorporationFileUrl) {
                      <span class="badge bg-success-subtle text-success ms-1">Attached ✓</span>
                    }
                  </label>
                  <input type="file" class="form-control form-control-sm" accept=".pdf,.png,.jpg,.jpeg" (change)="onFileSelect($event, 'INCORPORATION')" />
                  @if (isUploadingIncorporation) {
                    <div class="small text-gold mt-1">Uploading document...</div>
                  } @else if (incorporationFileUrl) {
                    <div class="small text-muted mt-1 text-truncate">File: {{ incorporationFileUrl }}</div>
                  }
                </div>

                <!-- Company PAN Card / Proof -->
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">
                    Company PAN Card Proof
                    @if (panFileUrl) {
                      <span class="badge bg-success-subtle text-success ms-1">Attached ✓</span>
                    }
                  </label>
                  <input type="file" class="form-control form-control-sm" accept=".pdf,.png,.jpg,.jpeg" (change)="onFileSelect($event, 'PAN')" />
                  @if (isUploadingPan) {
                    <div class="small text-gold mt-1">Uploading document...</div>
                  } @else if (panFileUrl) {
                    <div class="small text-muted mt-1 text-truncate">File: {{ panFileUrl }}</div>
                  }
                </div>

                <!-- DPIIT Certificate -->
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">
                    DPIIT Certificate (Optional)
                    @if (dpiitFileUrl) {
                      <span class="badge bg-success-subtle text-success ms-1">Attached ✓</span>
                    }
                  </label>
                  <input type="file" class="form-control form-control-sm" accept=".pdf,.png,.jpg,.jpeg" (change)="onFileSelect($event, 'DPIIT')" />
                  @if (isUploadingDpiit) {
                    <div class="small text-gold mt-1">Uploading document...</div>
                  } @else if (dpiitFileUrl) {
                    <div class="small text-muted mt-1 text-truncate">File: {{ dpiitFileUrl }}</div>
                  }
                </div>
              </div>
            </div>

          </div>

          <!-- Actions -->
          <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
            <button type="button" class="btn btn-pill-subtle py-2 px-4" (click)="close.emit()">
              Cancel
            </button>
            <button type="submit" class="btn btn-gold py-2 px-4 shadow-sm" [disabled]="isSubmitting || isUploadingAny()">
              {{ isSubmitting ? 'Submitting Documents...' : 'Submit for Verification' }}
            </button>
          </div>
        </form>

      </div>
    </div>
  `
})
export class StatutoryVerificationModalComponent implements OnInit {
  @Input({ required: true }) startup!: Startup;
  @Output() close = new EventEmitter<void>();
  @Output() verified = new EventEmitter<Startup>();

  private fb = inject(FormBuilder);
  private startupService = inject(StartupService);

  isSubmitting = false;
  submitted = false;
  errorMessage = '';
  fileUploadError = '';
  todayStr = new Date().toISOString().split('T')[0];

  incorporationFileUrl = '';
  panFileUrl = '';
  dpiitFileUrl = '';
  isUploadingIncorporation = false;
  isUploadingPan = false;
  isUploadingDpiit = false;

  verificationForm: FormGroup = this.fb.group({
    entityType: ['Private Limited Company', Validators.required],
    cinLlpin: ['', [IndiaFormValidators.cinOrLlpin]],
    companyPan: ['', [IndiaFormValidators.trimmedRequired, IndiaFormValidators.pan]],
    incorporationDate: ['', [IndiaFormValidators.pastOrToday]],
    registeredAddress: ['', [IndiaFormValidators.trimmedRequired]],
    dpiitRecognitionNumber: ['']
  });

  ngOnInit(): void {
    if (this.startup) {
      this.verificationForm.patchValue({
        entityType: this.startup.entityType || 'Private Limited Company',
        cinLlpin: this.startup.cinLlpin || '',
        companyPan: this.startup.companyPan || '',
        incorporationDate: this.startup.incorporationDate || '',
        registeredAddress: this.startup.registeredAddress || '',
        dpiitRecognitionNumber: this.startup.dpiitRecognitionNumber || ''
      });
      this.incorporationFileUrl = this.startup.incorporationCertificateUrl || '';
      this.dpiitFileUrl = this.startup.dpiitCertificateUrl || '';
      this.panFileUrl = this.startup.panCertificateUrl || '';
    }
    this.syncCinValidator();
  }

  isCinRequired(): boolean {
    const type = this.verificationForm.get('entityType')?.value || '';
    return type === 'Private Limited Company' || type === 'Limited Liability Partnership' || type === 'One Person Company';
  }

  onEntityTypeChange(): void {
    this.syncCinValidator();
  }

  private syncCinValidator(): void {
    const cinCtrl = this.verificationForm.get('cinLlpin');
    if (!cinCtrl) return;
    if (this.isCinRequired()) {
      cinCtrl.setValidators([IndiaFormValidators.trimmedRequired, IndiaFormValidators.cinOrLlpin]);
    } else {
      cinCtrl.setValidators([IndiaFormValidators.cinOrLlpin]);
    }
    cinCtrl.updateValueAndValidity();
  }

  hasError(name: string): boolean {
    return showFieldError(this.verificationForm.get(name), this.submitted);
  }

  getError(name: string, labels: { required?: string } = {}): string {
    return getControlErrorMessage(this.verificationForm.get(name), labels);
  }

  isUploadingAny(): boolean {
    return this.isUploadingIncorporation || this.isUploadingPan || this.isUploadingDpiit;
  }

  onFileSelect(event: Event, type: 'INCORPORATION' | 'PAN' | 'DPIIT'): void {
    const input = event.target as HTMLInputElement;
    if (!input.files || input.files.length === 0) return;
    const file = input.files[0];
    this.fileUploadError = '';

    const allowedTypes = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
    const maxBytes = 10 * 1024 * 1024;
    if (!allowedTypes.includes(file.type) && !/\.(pdf|png|jpe?g)$/i.test(file.name)) {
      this.fileUploadError = 'Unsupported file type. Please upload a PDF, PNG, or JPG file.';
      input.value = '';
      return;
    }
    if (file.size > maxBytes) {
      this.fileUploadError = 'File size exceeds 10 MB limit. Please upload a smaller document.';
      input.value = '';
      return;
    }

    if (type === 'INCORPORATION') this.isUploadingIncorporation = true;
    else if (type === 'PAN') this.isUploadingPan = true;
    else if (type === 'DPIIT') this.isUploadingDpiit = true;

    this.startupService.uploadDocumentFile(file).subscribe({
      next: (res) => {
        if (type === 'INCORPORATION') {
          this.isUploadingIncorporation = false;
          this.incorporationFileUrl = res.data.fileUrl;
        } else if (type === 'PAN') {
          this.isUploadingPan = false;
          this.panFileUrl = res.data.fileUrl;
        } else if (type === 'DPIIT') {
          this.isUploadingDpiit = false;
          this.dpiitFileUrl = res.data.fileUrl;
        }
      },
      error: (err) => {
        if (type === 'INCORPORATION') this.isUploadingIncorporation = false;
        else if (type === 'PAN') this.isUploadingPan = false;
        else if (type === 'DPIIT') this.isUploadingDpiit = false;
        this.fileUploadError = err.error?.message || 'Failed to upload document. Please ensure a valid PDF or image file.';
      }
    });
  }

  onSubmit(): void {
    this.submitted = true;
    this.errorMessage = '';

    if (this.verificationForm.invalid) {
      this.verificationForm.markAllAsTouched();
      this.errorMessage = 'Please fix the highlighted statutory fields before submitting.';
      return;
    }

    this.isSubmitting = true;

    const payload = {
      ...this.verificationForm.value,
      companyPan: this.verificationForm.value.companyPan.toUpperCase().trim(),
      cinLlpin: this.verificationForm.value.cinLlpin ? this.verificationForm.value.cinLlpin.toUpperCase().trim() : null,
      dpiitRecognitionNumber: this.verificationForm.value.dpiitRecognitionNumber ? this.verificationForm.value.dpiitRecognitionNumber.toUpperCase().trim() : null,
      incorporationDate: this.verificationForm.value.incorporationDate || null,
      incorporationCertificateUrl: this.incorporationFileUrl || null,
      dpiitCertificateUrl: this.dpiitFileUrl || null,
      panCertificateUrl: this.panFileUrl || null
    };

    this.startupService.submitVerification(this.startup.id, payload).subscribe({
      next: (res) => {
        this.isSubmitting = false;
        if (res.success && res.data) {
          this.verified.emit(res.data);
          this.close.emit();
        }
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMessage = applyServerValidationErrors(this.verificationForm, err);
      }
    });
  }
}
