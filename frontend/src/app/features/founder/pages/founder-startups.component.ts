import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule, FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { StartupService } from '../../../core/services/startup.service';
import { PaymentService } from '../../../core/services/payment.service';
import { Startup } from '../../../core/models/startup.models';
import { SubscriptionPlan, SubscriptionRecord } from '../../../core/models/payment.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { StatutoryVerificationModalComponent } from '../../../shared/components/statutory-verification-modal/statutory-verification-modal.component';
import { IndiaFormValidators } from '../../../core/validators/india-form.validators';
import { applyServerValidationErrors, getControlErrorMessage, showFieldError } from '../../../core/validators/form-error.util';

@Component({
  selector: 'app-founder-startups',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, ReactiveFormsModule, InrCurrencyPipe, StatutoryVerificationModalComponent],
  template: `
    <div class="founder-startups-page">
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Venture Registry</div>
          <h1 class="vb-page-title">My Startups</h1>
          <p class="vb-page-subtitle">Manage registered entities, statutory filings, lifecycle status, and startup subscriptions</p>
        </div>
        <div>
          <button type="button" class="btn btn-gold btn-sm" (click)="openCreateModal()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>Register Startup</span>
          </button>
        </div>
      </div>

      @if (actionFeedback()) {
        <div class="alert border rounded-3 py-2 px-3 mb-4 small d-flex justify-content-between align-items-center"
             [ngClass]="actionFeedback()!.type === 'error' ? 'alert-danger' : 'alert-success'">
          <span>{{ actionFeedback()!.text }}</span>
          <button type="button" class="btn-close btn-sm" (click)="actionFeedback.set(null)"></button>
        </div>
      }

      <!-- Startups Grid -->
      @if (isLoading()) {
        <div class="row g-4">
          @for (n of [1, 2]; track n) {
            <div class="col-lg-6">
              <div class="vb-surface p-4" style="height: 260px;">
                <div class="vb-skeleton mb-3" style="width: 45%; height: 20px;"></div>
                <div class="vb-skeleton mb-2" style="width: 70%; height: 24px;"></div>
                <div class="vb-skeleton mb-4" style="width: 100%; height: 80px;"></div>
              </div>
            </div>
          }
        </div>
      } @else if (startups().length === 0) {
        <div class="vb-empty-state my-3">
          <div class="vb-kpi-icon vb-kpi-icon-gold mx-auto mb-3">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
          </div>
          <h5 class="fw-semibold text-navy mb-1">No Startups Registered Yet</h5>
          <p class="text-slate small mb-3">
            Register your venture, compare subscription plans, and complete statutory verification to unlock investor discovery.
          </p>
          <button type="button" class="btn btn-gold btn-sm" (click)="openCreateModal()">
            Register First Startup
          </button>
        </div>
      } @else {
        <div class="row g-4">
          @for (st of startups(); track st.id) {
            <div class="col-lg-6">
              <div class="vb-surface vb-dash-card-hover h-100 p-4 d-flex flex-column justify-content-between"
                   [class.inactive-startup-card]="st.status === 'INACTIVE'">
                <div>
                  <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                    <div class="d-flex flex-wrap align-items-center gap-1">
                      <span class="badge bg-light text-navy border px-2 py-1 rounded-pill" style="font-size: 0.72rem;">{{ st.industry }}</span>
                      <span class="status-badge"
                            [ngClass]="st.status === 'INACTIVE' ? 'status-inactive' : 'status-active'">
                        {{ st.status === 'INACTIVE' ? 'INACTIVE' : 'ACTIVE' }}
                      </span>
                      @if (getStartupPlan(st.id); as planSub) {
                        <span class="badge-gold-subtle" style="font-size: 0.7rem;">
                          {{ planSub.plan.name }}
                        </span>
                      } @else {
                        <span class="badge bg-light text-muted border rounded-pill px-2 py-1" style="font-size: 0.7rem;">
                          Free Tier
                        </span>
                      }
                    </div>
                    <span class="badge rounded-pill px-2 py-1 border small" [ngClass]="getVerificationBadgeClass(st.verificationStatus)">
                      {{ st.verificationStatus }}
                    </span>
                  </div>

                  <h5 class="fw-bold text-navy mb-1">{{ st.name }}</h5>
                  <p class="text-slate small mb-3">{{ st.shortDescription }}</p>

                  <div class="vb-subtle-card border rounded-3 p-3 mb-3 small">
                    <div class="d-flex justify-content-between mb-1">
                      <span class="text-muted">Legal Entity</span>
                      <strong class="text-navy">{{ st.entityType || 'Pending' }}</strong>
                    </div>
                    <div class="d-flex justify-content-between mb-1">
                      <span class="text-muted">MCA CIN/LLPIN</span>
                      <code class="text-navy">{{ st.cinLlpin || 'Not submitted' }}</code>
                    </div>
                    <div class="d-flex justify-content-between mb-1">
                      <span class="text-muted">Company PAN</span>
                      <code class="text-navy">{{ st.companyPan || 'Not submitted' }}</code>
                    </div>
                    <div class="d-flex justify-content-between pt-2 border-top mt-2">
                      <span class="text-muted">Funding Target</span>
                      <strong class="text-navy tabular-nums">{{ st.fundingAmountRequired | inrCurrency }}</strong>
                    </div>
                  </div>
                </div>

                <!-- Action Toolbar -->
                <div class="pt-3 border-top mt-auto d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div class="d-flex flex-wrap gap-2">
                    <button type="button" class="btn btn-outline-navy btn-sm" (click)="openEditModal(st)">
                      Edit
                    </button>
                    <button type="button" class="btn btn-outline-navy btn-sm" (click)="selectedStartupForVerification = st">
                      {{ st.verificationStatus === 'VERIFIED' ? 'Update MCA' : 'Verify Entity' }}
                    </button>
                    <a [routerLink]="['/founder/subscription']" [queryParams]="{ startupId: st.id }" class="btn btn-pill-subtle btn-sm">
                      {{ getStartupPlan(st.id) ? 'Manage Plan' : 'Select Plan' }}
                    </a>
                  </div>

                  <div class="d-flex gap-2">
                    @if (st.status === 'INACTIVE') {
                      <button
                        type="button"
                        class="btn btn-outline-success btn-sm"
                        [disabled]="busyStartupId() === st.id"
                        (click)="reactivateStartup(st)">
                        Reactivate
                      </button>
                    } @else {
                      <button
                        type="button"
                        class="btn btn-outline-warning btn-sm"
                        [disabled]="busyStartupId() === st.id"
                        (click)="confirmDeactivate(st)">
                        Deactivate
                      </button>
                    }
                    <button
                      type="button"
                      class="btn btn-outline-danger btn-sm"
                      [disabled]="busyStartupId() === st.id"
                      (click)="confirmDelete(st)">
                      Delete
                    </button>
                  </div>
                </div>
              </div>
            </div>
          }
        </div>
      }

      <!-- Create / Edit Startup Modal (with Step 2 Subscription Plan Selection on Creation) -->
      @if (showFormModal) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" [style.max-width]="modalStep() === 2 ? '880px' : '660px'">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <div>
                <h5 class="fw-bold text-navy mb-0">
                  {{ editingStartup ? 'Edit Startup Entity' : (modalStep() === 1 ? 'Step 1: Register Startup Entity' : 'Step 2: Select Startup Subscription Plan') }}
                </h5>
                @if (!editingStartup) {
                  <small class="text-slate">
                    {{ modalStep() === 1 ? 'Provide venture details before choosing a subscription plan.' : 'Compare INR plans and choose whether to subscribe now or decide later.' }}
                  </small>
                }
              </div>
              <button type="button" class="btn-close" (click)="closeFormModal()"></button>
            </div>

            @if (formError()) {
              <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3">{{ formError() }}</div>
            }

            @if (modalStep() === 1) {
              <form [formGroup]="startupForm" (ngSubmit)="onStepOneSubmit()" novalidate>
                <div class="row g-3">
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Startup Name <span class="text-danger">*</span></label>
                    <input type="text" class="form-control" formControlName="name" placeholder="Acme Technologies Pvt Ltd" [class.is-invalid]="hasError('name')" />
                    @if (hasError('name')) {
                      <div class="invalid-feedback d-block small">{{ getError('name', { required: 'Please enter your startup name.' }) }}</div>
                    }
                  </div>
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Industry Sector <span class="text-danger">*</span></label>
                    <select class="form-select" formControlName="industry" [class.is-invalid]="hasError('industry')">
                      <option value="AI & DeepTech">AI &amp; DeepTech</option>
                      <option value="FinTech">FinTech</option>
                      <option value="Enterprise SaaS">Enterprise SaaS</option>
                      <option value="HealthTech">HealthTech</option>
                      <option value="CleanTech & EV">CleanTech &amp; EV</option>
                      <option value="AgriTech">AgriTech</option>
                      <option value="Logistics">Logistics</option>
                    </select>
                    @if (hasError('industry')) {
                      <div class="invalid-feedback d-block small">{{ getError('industry', { required: 'Please select an industry sector.' }) }}</div>
                    }
                  </div>
                  <div class="col-12">
                    <label class="form-label small fw-semibold text-navy">Short Elevator Pitch <span class="text-danger">*</span></label>
                    <input type="text" class="form-control" formControlName="shortDescription" placeholder="Autonomous AI orchestrator for BFSI compliance" [class.is-invalid]="hasError('shortDescription')" />
                    @if (hasError('shortDescription')) {
                      <div class="invalid-feedback d-block small">{{ getError('shortDescription', { required: 'Please enter a short description.' }) }}</div>
                    }
                  </div>
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Target Capital (INR) <span class="text-danger">*</span></label>
                    <input type="number" class="form-control" formControlName="fundingAmountRequired" placeholder="25000000" min="1" [class.is-invalid]="hasError('fundingAmountRequired')" />
                    @if (hasError('fundingAmountRequired')) {
                      <div class="invalid-feedback d-block small">{{ getError('fundingAmountRequired', { required: 'Please enter target capital.', min: 'Target capital must be greater than 0.' }) }}</div>
                    }
                  </div>
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Funding Stage</label>
                    <select class="form-select" formControlName="fundingStage">
                      <option value="Pre-Seed">Pre-Seed</option>
                      <option value="Seed Round">Seed Round</option>
                      <option value="Pre-Series A">Pre-Series A</option>
                      <option value="Series A">Series A</option>
                      <option value="Series B+">Series B+</option>
                    </select>
                  </div>
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Headquarters City</label>
                    <input type="text" class="form-control" formControlName="city" placeholder="Bengaluru" />
                  </div>
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">State</label>
                    <input type="text" class="form-control" formControlName="state" placeholder="Karnataka" />
                  </div>
                </div>

                <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                  <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="closeFormModal()">Cancel</button>
                  <button type="submit" class="btn btn-gold py-2 px-4" [disabled]="isSaving()">
                    @if (editingStartup) {
                      {{ isSaving() ? 'Saving Changes...' : 'Save Changes' }}
                    } @else {
                      Next: Compare &amp; Select Plan →
                    }
                  </button>
                </div>
              </form>
            } @else {
              <!-- Step 2: Plan Comparison & Selection -->
              <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
                <div class="small text-slate">
                  Selected Startup: <strong class="text-navy">{{ startupForm.get('name')?.value }}</strong>
                </div>
                <div class="btn-group rounded-pill p-1 bg-light border" role="group">
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill px-3 fw-semibold"
                    [ngClass]="selectedBillingCycle() === 'MONTHLY' ? 'btn-navy' : 'btn-light border-0 text-slate'"
                    (click)="selectedBillingCycle.set('MONTHLY')">
                    Monthly
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill px-3 fw-semibold"
                    [ngClass]="selectedBillingCycle() === 'ANNUAL' ? 'btn-gold' : 'btn-light border-0 text-slate'"
                    (click)="selectedBillingCycle.set('ANNUAL')">
                    Annual
                  </button>
                </div>
              </div>

              <div class="row g-3 mb-3">
                @for (plan of availablePlans(); track plan.id) {
                  <div class="col-md-4">
                    <div
                      class="card h-100 rounded-4 p-3 cursor-pointer transition-all selectable-card"
                      [class.selected]="selectedPlanCode() === plan.code"
                      (click)="selectedPlanCode.set(plan.code)">
                      <div class="d-flex justify-content-between align-items-start mb-2">
                        <h6 class="fw-bold text-navy mb-0">{{ plan.name }}</h6>
                        @if (plan.code === 'GROWTH') {
                          <span class="badge bg-gold text-navy rounded-pill" style="font-size: 0.65rem;">Popular</span>
                        }
                      </div>
                      <div class="fs-4 fw-bold text-gold mb-1">
                        @if (getPlanPrice(plan) <= 0) {
                          Free
                        } @else {
                          {{ getPlanPrice(plan) | inrCurrency }}
                        }
                        <small class="text-muted fw-normal fs-6">
                          /{{ selectedBillingCycle() === 'ANNUAL' ? 'yr' : 'mo' }}
                        </small>
                      </div>
                      <div class="small text-muted mb-2">
                        {{ plan.maxStartups }} Startup(s) • {{ plan.maxAppointmentsPerMonth || 5 }} Pitches/mo • {{ plan.maxProductsPerStartup || 3 }} Products
                      </div>
                      <ul class="list-unstyled small text-slate mb-0 d-flex flex-column gap-1">
                        @for (feat of (plan.features || []).slice(0, 4); track feat) {
                          <li>✓ {{ feat }}</li>
                        }
                      </ul>
                    </div>
                  </div>
                }
              </div>

              <!-- Plan Comparison Strip -->
              @if (availablePlans().length > 0) {
                <div class="table-responsive border rounded-3 mb-3">
                  <table class="table table-sm mb-0 small align-middle">
                    <thead class="bg-light">
                      <tr>
                        <th>Feature / Limit</th>
                        @for (plan of availablePlans(); track plan.id) {
                          <th class="text-center">{{ plan.name }}</th>
                        }
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <td class="text-slate">Max Startups</td>
                        @for (plan of availablePlans(); track plan.id) {
                          <td class="text-center fw-semibold">{{ plan.maxStartups }}</td>
                        }
                      </tr>
                      <tr>
                        <td class="text-slate">Investor Pitches / Mo</td>
                        @for (plan of availablePlans(); track plan.id) {
                          <td class="text-center fw-semibold">{{ plan.maxAppointmentsPerMonth || 5 }}</td>
                        }
                      </tr>
                      <tr>
                        <td class="text-slate">Direct Investor Messaging</td>
                        @for (plan of availablePlans(); track plan.id) {
                          <td class="text-center">{{ plan.directInvestorMessaging ? '✓' : '—' }}</td>
                        }
                      </tr>
                    </tbody>
                  </table>
                </div>
              }

              <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-3 border-top">
                <button type="button" class="btn btn-outline-secondary rounded-pill px-3" (click)="modalStep.set(1)">
                  ← Back to Details
                </button>
                <div class="d-flex flex-wrap gap-2">
                  <button
                    type="button"
                    class="btn btn-outline-navy rounded-pill px-3"
                    [disabled]="isSaving()"
                    (click)="registerStartupOnly()">
                    Save Startup (Select Plan Later)
                  </button>
                  <button
                    type="button"
                    class="btn btn-gold rounded-pill px-4 fw-semibold"
                    [disabled]="isSaving() || !selectedPlanCode()"
                    (click)="registerStartupWithPlan()">
                    {{ isSaving() ? 'Creating Startup...' : (isSelectedPlanFree() ? 'Register &amp; Activate Free Plan' : 'Register &amp; Continue to Payment →') }}
                  </button>
                </div>
              </div>
            }
          </div>
        </div>
      }

      <!-- Confirmation Modal for Deactivate / Safe Delete -->
      @if (pendingAction(); as action) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 480px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold mb-0" [ngClass]="action.type === 'delete' ? 'text-danger' : 'text-navy'">
                {{ action.type === 'delete' ? 'Delete Startup Safely?' : 'Deactivate Startup?' }}
              </h5>
              <button type="button" class="btn-close" (click)="pendingAction.set(null)"></button>
            </div>
            <p class="small text-slate mb-3">
              @if (action.type === 'delete') {
                Are you sure you want to delete <strong>{{ action.startup.name }}</strong>? Startups with active subscriptions, payment records, active pitch requests, or upcoming appointments cannot be deleted — deactivate them instead to preserve financial and audit records.
              } @else {
                Deactivating <strong>{{ action.startup.name }}</strong> removes it from public and investor discovery and pauses new interactions while preserving all appointments, enquiries, and transaction history. You can reactivate it anytime.
              }
            </p>
            <div class="d-flex justify-content-end gap-2">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="pendingAction.set(null)">Cancel</button>
              <button
                type="button"
                class="btn rounded-pill px-4 fw-semibold"
                [ngClass]="action.type === 'delete' ? 'btn-danger' : 'btn-warning text-dark'"
                [disabled]="busyStartupId() === action.startup.id"
                (click)="executePendingAction()">
                {{ action.type === 'delete' ? 'Confirm Delete' : 'Confirm Deactivate' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Statutory Verification Modal -->
      @if (selectedStartupForVerification) {
        <app-statutory-verification-modal
          [startup]="selectedStartupForVerification"
          (close)="selectedStartupForVerification = null"
          (verified)="onStartupVerified()">
        </app-statutory-verification-modal>
      }
    </div>
  `,
  styles: [`
    .inactive-startup-card {
      opacity: 0.85;
      border: 1px dashed var(--border-color) !important;
    }
    .cursor-pointer {
      cursor: pointer;
    }
  `]
})
export class FounderStartupsComponent implements OnInit {
  private startupService = inject(StartupService);
  private paymentService = inject(PaymentService);
  private fb = inject(FormBuilder);
  private router = inject(Router);

  startups = signal<Startup[]>([]);
  subscriptions = signal<SubscriptionRecord[]>([]);
  availablePlans = signal<SubscriptionPlan[]>([]);
  isLoading = signal(true);
  isSaving = signal(false);
  busyStartupId = signal<number | null>(null);
  actionFeedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  showFormModal = false;
  editingStartup: Startup | null = null;
  modalStep = signal<1 | 2>(1);
  formSubmitted = false;
  formError = signal<string | null>(null);

  selectedPlanCode = signal<string>('GROWTH');
  selectedBillingCycle = signal<'MONTHLY' | 'ANNUAL'>('MONTHLY');

  pendingAction = signal<{ type: 'deactivate' | 'delete'; startup: Startup } | null>(null);
  selectedStartupForVerification: Startup | null = null;

  startupForm: FormGroup = this.fb.group({
    name: ['', [IndiaFormValidators.trimmedRequired]],
    industry: ['AI & DeepTech', Validators.required],
    shortDescription: ['', [IndiaFormValidators.trimmedRequired]],
    fundingAmountRequired: [10000000, [Validators.required, Validators.min(1)]],
    fundingStage: ['Seed Round'],
    city: ['Bengaluru'],
    state: ['Karnataka']
  });

  ngOnInit(): void {
    this.loadData();
  }

  hasError(name: string): boolean {
    return showFieldError(this.startupForm.get(name), this.formSubmitted);
  }

  getError(name: string, labels: { required?: string; min?: string } = {}): string {
    return getControlErrorMessage(this.startupForm.get(name), labels);
  }

  loadData(): void {
    this.isLoading.set(true);
    forkJoin({
      startupsRes: this.startupService.getMyStartups().pipe(catchError(() => of(null))),
      subsRes: this.paymentService.getFounderSubscriptions().pipe(catchError(() => of(null))),
      plansRes: this.paymentService.getPlans().pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ startupsRes, subsRes, plansRes }) => {
        this.isLoading.set(false);
        if (startupsRes?.success && startupsRes.data) {
          this.startups.set(startupsRes.data);
        }
        if (subsRes?.success && subsRes.data) {
          this.subscriptions.set(subsRes.data);
        }
        if (plansRes?.success && plansRes.data) {
          this.availablePlans.set(plansRes.data);
          if (plansRes.data.length > 0 && !plansRes.data.some(p => p.code === this.selectedPlanCode())) {
            this.selectedPlanCode.set(plansRes.data[0].code);
          }
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  getStartupPlan(startupId: number): SubscriptionRecord | null {
    return this.subscriptions().find(s => s.status === 'ACTIVE' && s.startupId === startupId) || null;
  }

  getPlanPrice(plan: SubscriptionPlan): number {
    return this.selectedBillingCycle() === 'ANNUAL'
      ? Number(plan.priceAnnual ?? (plan.priceInr || 0) * 10)
      : Number(plan.priceMonthly ?? plan.priceInr ?? 0);
  }

  isSelectedPlanFree(): boolean {
    const plan = this.availablePlans().find(p => p.code === this.selectedPlanCode());
    return plan ? this.getPlanPrice(plan) <= 0 : false;
  }

  openCreateModal(): void {
    this.editingStartup = null;
    this.modalStep.set(1);
    this.formSubmitted = false;
    this.formError.set(null);
    this.startupForm.reset({
      name: '',
      industry: 'AI & DeepTech',
      shortDescription: '',
      fundingAmountRequired: 10000000,
      fundingStage: 'Seed Round',
      city: 'Bengaluru',
      state: 'Karnataka'
    });
    this.showFormModal = true;
  }

  openEditModal(st: Startup): void {
    this.editingStartup = st;
    this.modalStep.set(1);
    this.formSubmitted = false;
    this.formError.set(null);
    this.startupForm.patchValue({
      name: st.name,
      industry: st.industry,
      shortDescription: st.shortDescription,
      fundingAmountRequired: st.fundingAmountRequired || 10000000,
      fundingStage: st.fundingStage || 'Seed Round',
      city: st.city || 'Bengaluru',
      state: st.state || 'Karnataka'
    });
    this.showFormModal = true;
  }

  closeFormModal(): void {
    this.showFormModal = false;
    this.editingStartup = null;
  }

  onStepOneSubmit(): void {
    this.formSubmitted = true;
    this.formError.set(null);
    if (this.startupForm.invalid) {
      this.startupForm.markAllAsTouched();
      this.formError.set('Please complete all required startup fields.');
      return;
    }

    if (this.editingStartup) {
      this.isSaving.set(true);
      this.startupService.updateStartup(this.editingStartup.id, this.startupForm.value).subscribe({
        next: (res) => {
          this.isSaving.set(false);
          if (res.success) {
            this.closeFormModal();
            this.actionFeedback.set({ type: 'success', text: 'Startup details updated successfully.' });
            this.loadData();
          }
        },
        error: (err) => {
          this.isSaving.set(false);
          this.formError.set(applyServerValidationErrors(this.startupForm, err));
        }
      });
      return;
    }

    this.modalStep.set(2);
  }

  registerStartupOnly(): void {
    this.isSaving.set(true);
    this.formError.set(null);
    this.startupService.createStartup(this.startupForm.value).subscribe({
      next: (res) => {
        this.isSaving.set(false);
        if (res.success && res.data) {
          this.closeFormModal();
          this.actionFeedback.set({
            type: 'success',
            text: `${res.data.name} registered successfully. Select a subscription plan anytime under Subscription & Plans.`
          });
          this.loadData();
        }
      },
      error: (err) => {
        this.isSaving.set(false);
        this.formError.set(applyServerValidationErrors(this.startupForm, err));
      }
    });
  }

  registerStartupWithPlan(): void {
    this.isSaving.set(true);
    this.formError.set(null);
    const planCode = this.selectedPlanCode();
    const cycle = this.selectedBillingCycle();

    this.startupService.createStartup(this.startupForm.value).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const created = res.data;
          if (this.isSelectedPlanFree()) {
            this.paymentService.activateFreePlan(planCode, cycle, created.id).subscribe({
              next: () => {
                this.isSaving.set(false);
                this.closeFormModal();
                this.actionFeedback.set({
                  type: 'success',
                  text: `${created.name} registered with free ${planCode} plan activated.`
                });
                this.loadData();
              },
              error: (err) => {
                this.isSaving.set(false);
                this.closeFormModal();
                this.actionFeedback.set({
                  type: 'error',
                  text: err?.error?.message || `${created.name} was created, but free plan activation failed.`
                });
                this.loadData();
              }
            });
          } else {
            this.isSaving.set(false);
            this.closeFormModal();
            this.router.navigate(['/founder/subscription'], {
              queryParams: { startupId: created.id, plan: planCode, cycle, autostart: '1' }
            });
          }
        } else {
          this.isSaving.set(false);
        }
      },
      error: (err) => {
        this.isSaving.set(false);
        this.formError.set(applyServerValidationErrors(this.startupForm, err));
      }
    });
  }

  confirmDeactivate(st: Startup): void {
    this.pendingAction.set({ type: 'deactivate', startup: st });
  }

  confirmDelete(st: Startup): void {
    this.pendingAction.set({ type: 'delete', startup: st });
  }

  executePendingAction(): void {
    const action = this.pendingAction();
    if (!action) return;
    this.busyStartupId.set(action.startup.id);
    this.actionFeedback.set(null);

    if (action.type === 'deactivate') {
      this.startupService.deactivateStartup(action.startup.id).subscribe({
        next: () => {
          this.busyStartupId.set(null);
          this.pendingAction.set(null);
          this.actionFeedback.set({
            type: 'success',
            text: `${action.startup.name} has been deactivated and hidden from public discovery.`
          });
          this.loadData();
        },
        error: (err) => {
          this.busyStartupId.set(null);
          this.pendingAction.set(null);
          this.actionFeedback.set({
            type: 'error',
            text: err?.error?.message || 'Unable to deactivate startup.'
          });
        }
      });
    } else {
      this.startupService.deleteStartup(action.startup.id).subscribe({
        next: () => {
          this.busyStartupId.set(null);
          this.pendingAction.set(null);
          this.actionFeedback.set({
            type: 'success',
            text: `${action.startup.name} has been safely deleted.`
          });
          this.loadData();
        },
        error: (err) => {
          this.busyStartupId.set(null);
          this.pendingAction.set(null);
          this.actionFeedback.set({
            type: 'error',
            text: err?.error?.message || 'Cannot delete this startup while active dependencies exist.'
          });
        }
      });
    }
  }

  reactivateStartup(st: Startup): void {
    this.busyStartupId.set(st.id);
    this.actionFeedback.set(null);
    this.startupService.reactivateStartup(st.id).subscribe({
      next: () => {
        this.busyStartupId.set(null);
        this.actionFeedback.set({
          type: 'success',
          text: `${st.name} has been reactivated.`
        });
        this.loadData();
      },
      error: (err) => {
        this.busyStartupId.set(null);
        this.actionFeedback.set({
          type: 'error',
          text: err?.error?.message || 'Unable to reactivate startup.'
        });
      }
    });
  }

  onStartupVerified(): void {
    this.loadData();
  }

  getVerificationBadgeClass(status?: string): string {
    switch ((status || '').toUpperCase()) {
      case 'VERIFIED': return 'bg-success-subtle text-success border-success-subtle';
      case 'PENDING':
      case 'UNDER_REVIEW': return 'bg-warning-subtle text-warning-emphasis border-warning-subtle';
      case 'REJECTED':
      case 'RESUBMISSION_REQUIRED': return 'bg-danger-subtle text-danger border-danger-subtle';
      default: return 'bg-light text-muted border';
    }
  }
}
