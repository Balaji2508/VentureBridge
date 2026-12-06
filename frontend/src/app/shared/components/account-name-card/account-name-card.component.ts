import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { AuthService } from '../../../core/services/auth.service';
import { applyServerValidationErrors, getControlErrorMessage, showFieldError } from '../../../core/validators/form-error.util';

const NAME_PATTERN = /^[\p{L}\p{M}][\p{L}\p{M}\s'.-]{0,49}$/u;

@Component({
  selector: 'app-account-name-card',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  template: `
    <div class="vb-dash-card p-4 mb-4 vb-account-name-card">
      <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-3">
        <div>
          <h5 class="fw-semibold text-navy mb-1">Personal Identity &amp; Display Name</h5>
          <p class="text-slate small mb-0">Displayed across your dashboard, sidebar, and communications</p>
        </div>
        @if (!isEditing()) {
          <button type="button" class="btn btn-pill-subtle btn-sm flex-shrink-0" (click)="startEditing()">
            Edit Profile
          </button>
        }
      </div>

      @if (saveSuccess()) {
        <div class="alert alert-success border rounded-3 small py-2 mb-3 d-flex align-items-center gap-2">
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          <span>Name updated to <strong>{{ authService.currentUser()?.fullName }}</strong> successfully.</span>
        </div>
      }

      @if (saveError()) {
        <div class="alert alert-danger border-0 rounded-3 small py-2 mb-3">
          {{ saveError() }}
        </div>
      }

      @if (!isEditing()) {
        <div class="row g-3">
          <div class="col-md-4">
            <div class="small text-muted mb-1">First Name</div>
            <div class="fw-semibold text-navy">{{ authService.currentUser()?.firstName || splitFirstName() }}</div>
          </div>
          <div class="col-md-4">
            <div class="small text-muted mb-1">Last Name</div>
            <div class="fw-semibold text-navy">{{ authService.currentUser()?.lastName || splitLastName() }}</div>
          </div>
          <div class="col-md-4">
            <div class="small text-muted mb-1">Registered Email</div>
            <div class="fw-semibold text-navy text-truncate">{{ authService.currentUser()?.email }}</div>
          </div>
        </div>
      } @else {
        <form [formGroup]="nameForm" (ngSubmit)="onSave()" novalidate>
          <div class="row g-3">
            <div class="col-md-6">
              <label class="form-label small fw-semibold text-navy" for="acc-first-name">
                First Name <span class="text-danger">*</span>
              </label>
              <input
                id="acc-first-name"
                type="text"
                maxlength="50"
                class="form-control rounded-3"
                formControlName="firstName"
                placeholder="Enter your first name"
                (input)="clearError()"
                [class.is-invalid]="hasError('firstName')" />
              @if (hasError('firstName')) {
                <div class="invalid-feedback d-block small">
                  {{ getError('firstName', { required: 'First name is required.', pattern: 'Enter a valid name using letters, spaces, hyphens, or apostrophes.' }) }}
                </div>
              }
            </div>

            <div class="col-md-6">
              <label class="form-label small fw-semibold text-navy" for="acc-last-name">
                Last Name <span class="text-danger">*</span>
              </label>
              <input
                id="acc-last-name"
                type="text"
                maxlength="50"
                class="form-control rounded-3"
                formControlName="lastName"
                placeholder="Enter your last name"
                (input)="clearError()"
                [class.is-invalid]="hasError('lastName')" />
              @if (hasError('lastName')) {
                <div class="invalid-feedback d-block small">
                  {{ getError('lastName', { required: 'Last name is required.', pattern: 'Enter a valid name using letters, spaces, hyphens, or apostrophes.' }) }}
                </div>
              }
            </div>
          </div>

          <div class="d-flex justify-content-end gap-2 mt-3 pt-3 border-top">
            <button type="button" class="btn btn-pill-subtle btn-sm px-3" [disabled]="isSaving()" (click)="cancelEditing()">
              Cancel
            </button>
            <button type="submit" class="btn btn-gold btn-sm px-3" [disabled]="isSaving()">
              {{ isSaving() ? 'Saving...' : 'Save Changes' }}
            </button>
          </div>
        </form>
      }
    </div>
  `
})
export class AccountNameCardComponent implements OnInit {
  private fb = inject(FormBuilder);
  authService = inject(AuthService);

  isEditing = signal(false);
  isSaving = signal(false);
  saveSuccess = signal(false);
  saveError = signal<string | null>(null);
  submitted = signal(false);

  nameForm: FormGroup = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(50), Validators.pattern(NAME_PATTERN)]],
    lastName: ['', [Validators.required, Validators.maxLength(50), Validators.pattern(NAME_PATTERN)]]
  });

  ngOnInit(): void {
    this.syncFromCurrentUser();
    this.authService.refreshCurrentUser().subscribe({
      next: () => {
        if (!this.isEditing()) {
          this.syncFromCurrentUser();
        }
      },
      error: () => { /* keep cached session if offline */ }
    });
  }

  splitFirstName(): string {
    const full = (this.authService.currentUser()?.fullName || '').trim();
    if (!full) return '—';
    return full.split(/\s+/)[0] || '—';
  }

  splitLastName(): string {
    const full = (this.authService.currentUser()?.fullName || '').trim();
    if (!full) return '—';
    const parts = full.split(/\s+/);
    return parts.length > 1 ? parts.slice(1).join(' ') : '—';
  }

  startEditing(): void {
    this.syncFromCurrentUser();
    this.submitted.set(false);
    this.saveSuccess.set(false);
    this.saveError.set(null);
    this.isEditing.set(true);
  }

  cancelEditing(): void {
    this.syncFromCurrentUser();
    this.submitted.set(false);
    this.saveError.set(null);
    this.isEditing.set(false);
  }

  clearError(): void {
    if (this.saveError()) {
      this.saveError.set(null);
    }
  }

  hasError(name: string): boolean {
    return showFieldError(this.nameForm.get(name), this.submitted());
  }

  getError(name: string, labels: any = {}): string {
    return getControlErrorMessage(this.nameForm.get(name), labels);
  }

  onSave(): void {
    const first = String(this.nameForm.get('firstName')?.value ?? '').trim().replace(/\s+/g, ' ');
    const last = String(this.nameForm.get('lastName')?.value ?? '').trim().replace(/\s+/g, ' ');
    this.nameForm.patchValue({ firstName: first, lastName: last }, { emitEvent: false });
    this.nameForm.get('firstName')?.updateValueAndValidity();
    this.nameForm.get('lastName')?.updateValueAndValidity();

    this.submitted.set(true);
    this.saveSuccess.set(false);
    this.saveError.set(null);

    if (this.nameForm.invalid) {
      this.nameForm.markAllAsTouched();
      this.saveError.set('Please enter a valid first name and last name.');
      return;
    }

    this.isSaving.set(true);
    this.authService.updateProfileName(first, last).subscribe({
      next: () => {
        this.isSaving.set(false);
        this.isEditing.set(false);
        this.saveSuccess.set(true);
        setTimeout(() => this.saveSuccess.set(false), 3500);
      },
      error: (err) => {
        this.isSaving.set(false);
        this.saveError.set(applyServerValidationErrors(this.nameForm, err));
      }
    });
  }

  private syncFromCurrentUser(): void {
    const u = this.authService.currentUser();
    if (!u) return;
    const first = (u.firstName || this.splitFirstName()).replace('—', '');
    const last = (u.lastName || this.splitLastName()).replace('—', '');
    this.nameForm.patchValue({ firstName: first, lastName: last }, { emitEvent: false });
  }
}
