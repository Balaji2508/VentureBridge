import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { PaymentService } from '../../../core/services/payment.service';
import { StartupService } from '../../../core/services/startup.service';
import { AuthService } from '../../../core/services/auth.service';
import { Startup } from '../../../core/models/startup.models';
import {
  SubscriptionPlan,
  SubscriptionOverview,
  SubscriptionRequestConfirmation
} from '../../../core/models/payment.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-founder-subscription',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, InrCurrencyPipe, IstDatePipe, StatusBadgeComponent],
  template: `
    <div class="founder-subscription-page">
      <!-- Page Header -->
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Founder Membership</div>
          <h1 class="vb-page-title">Subscription &amp; Membership Plans</h1>
          <p class="vb-page-subtitle">
            Select your VentureBridge membership tier, review GST billing breakdown in INR, and submit a subscription request
          </p>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-2">
          @if (startups().length > 0) {
            <select
              class="form-select form-select-sm"
              style="width: 220px;"
              [ngModel]="selectedStartupId()"
              (ngModelChange)="onSelectStartup($event)"
              aria-label="Filter subscription by startup">
              @for (s of startups(); track s.id) {
                <option [ngValue]="s.id">{{ s.name }}</option>
              }
            </select>
          }
          <a routerLink="/founder/payments" class="btn btn-outline-navy btn-sm">
            Payment History &amp; Invoices
          </a>
        </div>
      </div>

      <!-- Error Notice -->
      @if (errorMessage()) {
        <div class="alert alert-danger border rounded-4 p-3 mb-4 d-flex justify-content-between align-items-center small">
          <span>{{ errorMessage() }}</span>
          <button type="button" class="btn-close btn-sm" (click)="errorMessage.set(null)"></button>
        </div>
      }

      <!-- Pending Request Notice Banner -->
      @if (!isLoading() && overview()?.hasPendingPayment) {
        <div class="alert alert-warning border rounded-4 p-3 mb-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2 small">
          <div>
            <strong>Pending Subscription Request:</strong>
            Your request <code class="font-monospace fw-bold">{{ overview()?.pendingOrderId }}</code> for
            <strong>{{ overview()?.pendingPlanName }}</strong>
            ({{ (overview()?.pendingAmountInr || 0) | inrCurrency }} incl. GST) is currently
            <strong>PENDING_PAYMENT</strong>. Payment confirmation is handled separately by platform administration before activation.
          </div>
          <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill px-3 py-1 flex-shrink-0">
            Payment: PENDING
          </span>
        </div>
      }

      @if (isLoading()) {
        <div class="row g-4 mb-4">
          @for (i of [1,2,3]; track i) {
            <div class="col-md-4"><div class="vb-skeleton" style="height: 320px;"></div></div>
          }
        </div>
      } @else {
        <!-- Top Subscription Status Card -->
        <div class="vb-surface p-3 p-md-4 mb-4 status-banner-card"
             [class.status-banner-active]="isEffectiveActive()"
             [class.status-banner-expired]="overview()?.effectiveStatus === 'EXPIRED'">
          <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
            <div class="d-flex align-items-center gap-3">
              @if (isEffectiveActive() && activeSubscription(); as curSub) {
                <span class="badge-gold-subtle rounded-pill px-3 py-2 fw-semibold" style="font-size: 0.72rem;">
                  ACTIVE PLAN
                </span>
                <div>
                  <h5 class="fw-semibold text-navy mb-0">
                    Your Current Plan: {{ curSub.plan.name }}
                  </h5>
                  <span class="text-slate small">
                    Status: <strong class="text-success">{{ curSub.status }}</strong>
                    • Valid through: <strong class="font-mono text-navy">{{ curSub.endDate | istDate:'date' }}</strong>
                    • {{ curSub.billingCycle || 'MONTHLY' }} Billing
                  </span>
                </div>
              } @else if (overview()?.hasPendingPayment) {
                <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill px-3 py-2 small fw-semibold">
                  PENDING_PAYMENT
                </span>
                <div>
                  <h5 class="fw-semibold text-navy mb-0">Subscription Request Awaiting Payment Confirmation</h5>
                  <span class="text-slate small">
                    Reference {{ overview()?.pendingOrderId }} • Plan remains pending until Admin verifies payment receipt.
                  </span>
                </div>
              } @else if (overview()?.effectiveStatus === 'EXPIRED') {
                <span class="badge bg-danger-subtle text-danger border border-danger-subtle rounded-pill px-3 py-2 small fw-semibold">
                  EXPIRED
                </span>
                <div>
                  <h5 class="fw-semibold text-navy mb-0">Your subscription has expired.</h5>
                  <span class="text-slate small">
                    Expired on {{ overview()?.subscription?.endDate | istDate:'date' }}. Submit a renewal request below.
                  </span>
                </div>
              } @else {
                <span class="badge bg-subtle text-slate border rounded-pill px-3 py-2 small fw-semibold">
                  NO ACTIVE TIER
                </span>
                <div>
                  <h5 class="fw-semibold text-navy mb-0">You currently have no active subscription.</h5>
                  <span class="text-slate small">
                    Choose a membership tier below and submit a subscription request to get started.
                  </span>
                </div>
              }
            </div>

            <div class="d-flex align-items-center gap-2">
              <span class="badge bg-subtle text-navy border px-3 py-2 rounded-pill small">
                INR Billing • 18% GST Invoice
              </span>
            </div>
          </div>
        </div>

        <!-- Plans Toolbar & Billing Cycle Selector -->
        <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-4">
          <div>
            <h5 class="fw-semibold text-navy mb-0">Step 1 &amp; 2 — Select Plan &amp; Billing Cycle</h5>
            <span class="text-slate small">All prices displayed in Indian Rupees (₹) excluding 18% GST</span>
          </div>

          <div class="vb-segmented" role="group" aria-label="Billing cycle toggle">
            <button
              type="button"
              class="btn btn-sm"
              [class.active]="selectedBillingCycle() === 'MONTHLY'"
              (click)="selectedBillingCycle.set('MONTHLY')">
              Monthly Billing
            </button>
            <button
              type="button"
              class="btn btn-sm"
              [class.active]="selectedBillingCycle() === 'ANNUAL'"
              (click)="selectedBillingCycle.set('ANNUAL')">
              Annual (Save 17%)
            </button>
          </div>
        </div>

        <!-- Plans Grid -->
        <div class="row g-4 mb-4">
          @for (plan of plans(); track plan.id) {
            <div class="col-md-4 d-flex">
              <div
                class="vb-surface w-100 p-4 d-flex flex-column justify-content-between plan-card"
                [class.current-active-card]="isCurrentActivePlan(plan)"
                [class.featured-card]="!isCurrentActivePlan(plan) && plan.code === 'GROWTH'">
                <div>
                  <!-- Top Badges -->
                  <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
                    <span
                      class="badge rounded-pill px-3 py-1 text-uppercase fw-bold tier-code-pill"
                      [ngClass]="plan.code === 'GROWTH' || isCurrentActivePlan(plan) ? 'tier-code-accent' : 'tier-code-neutral'">
                      {{ plan.code }}
                    </span>

                    @if (isCurrentActivePlan(plan)) {
                      <span class="badge rounded-pill bg-success-subtle text-success border border-success-subtle px-3 py-1 fw-bold" style="font-size: 0.72rem;">
                        ✓ CURRENT PLAN
                      </span>
                    } @else if (plan.code === 'GROWTH') {
                      <span class="badge-gold-subtle rounded-pill px-3 py-1 fw-semibold" style="font-size: 0.72rem;">
                        Most Popular
                      </span>
                    }
                  </div>

                  <h4 class="font-serif fw-bold text-navy mb-2">{{ plan.name }}</h4>
                  <p class="text-slate small mb-3" style="min-height: 42px;">{{ plan.description }}</p>

                  <!-- Pricing Box using theme tokens -->
                  <div class="vb-subtle-card p-3 rounded-3 mb-3 border">
                    <div class="d-flex align-items-baseline gap-1">
                      <span class="fs-2 fw-bold text-navy font-mono">{{ getPlanCyclePrice(plan, selectedBillingCycle()) | inrCurrency }}</span>
                      <span class="text-muted small"> / {{ selectedBillingCycle() === 'ANNUAL' ? 'year' : 'month' }}</span>
                    </div>
                    <div class="text-slate small mt-1" style="font-size: 0.76rem;">
                      + 18% GST ({{ (getPlanCyclePrice(plan, selectedBillingCycle()) * 0.18) | inrCurrency }}) =
                      <strong class="text-navy">{{ (getPlanCyclePrice(plan, selectedBillingCycle()) * 1.18) | inrCurrency }} total</strong>
                    </div>
                  </div>

                  <!-- Active Plan Validity Box (Theme Token Safe) -->
                  @if (isCurrentActivePlan(plan) && activeSubscription(); as sub) {
                    <div class="active-plan-details p-3 rounded-3 mb-3 border">
                      <div class="d-flex justify-content-between align-items-center mb-1 small">
                        <span class="fw-semibold text-success">Status:</span>
                        <app-status-badge [status]="sub.status"></app-status-badge>
                      </div>
                      <div class="d-flex justify-content-between small text-slate mb-1">
                        <span>Started:</span>
                        <strong class="text-navy font-mono">{{ sub.startDate | istDate:'date' }}</strong>
                      </div>
                      <div class="d-flex justify-content-between small text-slate">
                        <span>Valid Until:</span>
                        <strong class="text-navy font-mono">{{ sub.endDate | istDate:'date' }}</strong>
                      </div>
                    </div>
                  }

                  <!-- Features Checklist -->
                  <ul class="list-unstyled small d-flex flex-column gap-2 mb-4 text-slate">
                    @for (feat of plan.features; track feat) {
                      <li class="d-flex align-items-start gap-2">
                        <span class="text-gold fw-bold">✓</span>
                        <span>{{ feat }}</span>
                      </li>
                    }
                  </ul>
                </div>

                <!-- Card Footer -->
                @if (!isCurrentActivePlan(plan)) {
                  <div class="mt-auto pt-3 border-top">
                    <button
                      type="button"
                      class="btn w-100 rounded-pill py-2 fw-semibold"
                      [ngClass]="plan.code === 'GROWTH' ? 'btn-gold' : 'btn-outline-navy'"
                      (click)="openUpgradeWizard(plan)"
                      [disabled]="isSubmittingRequest()">
                      {{ getActionLabel(plan) }}
                    </button>
                  </div>
                } @else {
                  <div class="mt-auto pt-3 border-top text-center">
                    <span class="small fw-semibold text-success d-block py-1">
                      ✓ Active Membership • Valid through {{ activeSubscription()?.endDate | istDate:'date' }}
                    </span>
                  </div>
                }
              </div>
            </div>
          } @empty {
            <div class="col-12">
              <div class="vb-surface vb-empty-state">
                <h5 class="fw-semibold text-navy mb-1">No Subscription Plans Available</h5>
                <p class="text-slate small mb-0">Subscription plans are currently being configured by platform administration.</p>
              </div>
            </div>
          }
        </div>
      }

      <!-- 5-STEP SUBSCRIPTION REQUEST WIZARD MODAL (Zero Razorpay) -->
      @if (wizardPlan()) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 620px; max-height: 92vh; overflow-y: auto;">
            <div class="d-flex justify-content-between align-items-start pb-3 border-bottom mb-3">
              <div>
                <div class="vb-eyebrow mb-1">Subscription Upgrade Request</div>
                <h5 class="font-serif fw-bold text-navy mb-0">
                  {{ wizardStep() === 'CONFIRMATION' ? 'Subscription Request Submitted' : wizardPlan()!.name }}
                </h5>
              </div>
              <button type="button" class="btn-close" (click)="closeWizard()"></button>
            </div>

            <!-- Wizard Step Progress Indicator -->
            @if (wizardStep() !== 'CONFIRMATION') {
              <div class="d-flex flex-wrap gap-2 mb-4 pb-3 border-bottom small">
                <span class="badge rounded-pill px-3 py-1" [ngClass]="wizardStep() === 'REVIEW' ? 'btn-gold' : 'bg-subtle text-slate border'">
                  Steps 1–3: Plan, Cycle &amp; GST Review
                </span>
                <span class="badge rounded-pill px-3 py-1" [ngClass]="wizardStep() === 'DETAILS' ? 'btn-gold' : 'bg-subtle text-slate border'">
                  Step 4 &amp; 5: Details &amp; Confirm Request
                </span>
              </div>
            }

            @if (wizardError()) {
              <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3">{{ wizardError() }}</div>
            }

            <!-- STEPS 1-3: PLAN, BILLING CYCLE & GST REVIEW -->
            @if (wizardStep() === 'REVIEW' && wizardPlan(); as plan) {
              <div class="d-flex flex-column gap-3">
                <div class="row g-3">
                  <div class="col-sm-6">
                    <label class="form-label small fw-semibold text-navy">Step 1 — Selected Plan</label>
                    <select class="form-select" [ngModel]="plan.id" (ngModelChange)="switchWizardPlan($event)">
                      @for (p of plans(); track p.id) {
                        @if (!isCurrentActivePlan(p)) {
                          <option [ngValue]="p.id">{{ p.name }} ({{ p.code }})</option>
                        }
                      }
                    </select>
                  </div>
                  <div class="col-sm-6">
                    <label class="form-label small fw-semibold text-navy">Step 2 — Billing Cycle</label>
                    <select class="form-select" [ngModel]="wizardBillingCycle()" (ngModelChange)="wizardBillingCycle.set($event)">
                      <option value="MONTHLY">Monthly (1 Month / 30 Days)</option>
                      <option value="ANNUAL">Annual (12 Months / Save 17%)</option>
                    </select>
                  </div>
                </div>

                <!-- Step 3: Complete Financial Breakdown -->
                <div class="vb-subtle-card p-3 rounded-4 border small">
                  <div class="fw-semibold text-navy mb-2">Step 3 — Review Subscription Summary (INR)</div>
                  <div class="d-flex justify-content-between py-1">
                    <span class="text-slate">Selected Plan</span>
                    <strong class="text-navy">{{ plan.name }} ({{ plan.code }})</strong>
                  </div>
                  <div class="d-flex justify-content-between py-1">
                    <span class="text-slate">Billing Cycle &amp; Duration</span>
                    <strong class="text-navy">{{ wizardBillingCycle() }} • {{ wizardDurationLabel() }}</strong>
                  </div>
                  <div class="d-flex justify-content-between py-1">
                    <span class="text-slate">Base Subscription Price</span>
                    <strong class="text-navy font-mono">{{ wizardBaseAmount() | inrCurrency }}</strong>
                  </div>
                  <div class="d-flex justify-content-between py-1">
                    <span class="text-slate">GST (18%)</span>
                    <strong class="text-navy font-mono">{{ wizardGstAmount() | inrCurrency }}</strong>
                  </div>
                  <div class="d-flex justify-content-between pt-2 mt-2 border-top">
                    <strong class="text-navy">Total Payable Amount (INR)</strong>
                    <strong class="fs-5 text-gold font-mono">{{ wizardTotalAmount() | inrCurrency }}</strong>
                  </div>
                </div>

                <div class="d-flex justify-content-end gap-2 pt-2 border-top">
                  <button type="button" class="btn btn-pill-subtle px-3" (click)="closeWizard()">Cancel</button>
                  <button type="button" class="btn btn-gold px-4" (click)="wizardStep.set('DETAILS')">
                    Continue to Customer Details →
                  </button>
                </div>
              </div>
            }

            <!-- STEP 4 & 5: CUSTOMER BILLING DETAILS & CONFIRM REQUEST -->
            @if (wizardStep() === 'DETAILS' && wizardPlan(); as plan) {
              <div class="d-flex flex-column gap-3">
                <div class="row g-3">
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Founder Name <span class="text-danger">*</span></label>
                    <input type="text" class="form-control" [(ngModel)]="detailForm.customerName" placeholder="Full Name" />
                  </div>
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Registered Email <span class="text-danger">*</span></label>
                    <input type="email" class="form-control" [(ngModel)]="detailForm.customerEmail" placeholder="name@startup.in" />
                  </div>
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Phone Number <span class="text-danger">*</span></label>
                    <input type="text" class="form-control" [(ngModel)]="detailForm.customerPhone" placeholder="+91 98XXXXXXXX" />
                  </div>
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Startup Name</label>
                    @if (startups().length > 0) {
                      <select class="form-select" [(ngModel)]="detailForm.startupId">
                        <option [ngValue]="null">Account-level Membership</option>
                        @for (st of startups(); track st.id) {
                          <option [ngValue]="st.id">{{ st.name }}</option>
                        }
                      </select>
                    } @else {
                      <input type="text" class="form-control" value="Founder Account" readonly />
                    }
                  </div>
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Selected Plan &amp; Cycle</label>
                    <input type="text" class="form-control" [value]="plan.name + ' (' + wizardBillingCycle() + ')'" readonly />
                  </div>
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Company GSTIN (Optional)</label>
                    <input type="text" class="form-control text-uppercase font-mono" maxlength="15" [(ngModel)]="detailForm.gstin" placeholder="29AABCV2026B1Z5" />
                  </div>
                </div>

                <div class="vb-subtle-card p-3 rounded-3 border small">
                  <div class="d-flex justify-content-between align-items-center">
                    <span class="text-slate">Total Payable (incl. 18% GST):</span>
                    <strong class="fs-5 text-gold font-mono">{{ wizardTotalAmount() | inrCurrency }}</strong>
                  </div>
                  <div class="text-slate mt-1" style="font-size: 0.76rem;">
                    Submitting this request generates a unique reference ID in <strong>PENDING_PAYMENT</strong> state. Your plan will activate only after platform payment verification.
                  </div>
                </div>

                <div class="d-flex justify-content-between gap-2 pt-2 border-top">
                  <button type="button" class="btn btn-pill-subtle px-3" (click)="wizardStep.set('REVIEW')">
                    ← Back to Review
                  </button>
                  <button
                    type="button"
                    class="btn btn-gold px-4 fw-semibold"
                    [disabled]="isSubmittingRequest()"
                    (click)="submitRequest()">
                    {{ isSubmittingRequest() ? 'Submitting Request...' : 'Confirm Subscription Request' }}
                  </button>
                </div>
              </div>
            }

            <!-- CONFIRMATION SCREEN -->
            @if (wizardStep() === 'CONFIRMATION' && requestConfirmation(); as conf) {
              <div class="d-flex flex-column gap-3">
                <div class="alert alert-warning border rounded-4 p-3 small mb-0">
                  <strong>Status: {{ conf.subscriptionStatus }}</strong> — {{ conf.message }}
                </div>

                <div class="vb-subtle-card p-3 rounded-4 border small">
                  <div class="d-flex justify-content-between py-1">
                    <span class="text-slate">Request Reference ID</span>
                    <strong class="text-navy font-mono">{{ conf.requestReference }}</strong>
                  </div>
                  <div class="d-flex justify-content-between py-1">
                    <span class="text-slate">Billing Reference</span>
                    <code class="text-navy">{{ conf.transactionReference }}</code>
                  </div>
                  <div class="d-flex justify-content-between py-1">
                    <span class="text-slate">Plan &amp; Billing Cycle</span>
                    <strong class="text-navy">{{ conf.planName }} ({{ conf.billingCycle }} • {{ conf.durationLabel }})</strong>
                  </div>
                  @if (conf.startupName) {
                    <div class="d-flex justify-content-between py-1">
                      <span class="text-slate">Startup</span>
                      <strong class="text-navy">{{ conf.startupName }}</strong>
                    </div>
                  }
                  <div class="d-flex justify-content-between py-1">
                    <span class="text-slate">Base + {{ conf.gstPercentage }}% GST</span>
                    <span class="text-navy font-mono">{{ conf.baseAmount | inrCurrency }} + {{ conf.gstAmount | inrCurrency }}</span>
                  </div>
                  <div class="d-flex justify-content-between py-1">
                    <span class="text-slate">Payment Status</span>
                    <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill">{{ conf.paymentStatus }}</span>
                  </div>
                  <div class="d-flex justify-content-between py-1">
                    <span class="text-slate">Subscription Status</span>
                    <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill">{{ conf.subscriptionStatus }}</span>
                  </div>
                  <div class="d-flex justify-content-between pt-2 mt-2 border-top">
                    <strong class="text-navy">Total Payable Amount</strong>
                    <strong class="fs-5 text-gold font-mono">{{ conf.totalAmount | inrCurrency }}</strong>
                  </div>
                </div>

                <div class="d-flex justify-content-end gap-2 pt-2 border-top">
                  <a routerLink="/founder/payments" class="btn btn-outline-navy px-3" (click)="closeWizard()">
                    View Billing History
                  </a>
                  <button type="button" class="btn btn-gold px-4" (click)="closeWizard()">Done</button>
                </div>
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .plan-card {
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      border: 1px solid var(--vb-border) !important;
      background-color: var(--vb-surface) !important;
      color: var(--vb-ink);
    }
    .plan-card:hover {
      transform: translateY(-3px);
      box-shadow: var(--vb-shadow-md) !important;
    }
    .featured-card {
      border: 2px solid var(--vb-accent) !important;
    }
    .current-active-card {
      border: 2px solid var(--vb-emerald) !important;
      background: linear-gradient(180deg, var(--vb-surface) 0%, var(--vb-surface-subtle) 100%) !important;
    }
    .status-banner-card {
      border-left: 4px solid var(--vb-ink-muted) !important;
    }
    .status-banner-active {
      border-left: 4px solid var(--vb-accent) !important;
    }
    .status-banner-expired {
      border-left: 4px solid var(--vb-rose) !important;
    }
    .active-plan-details {
      background-color: var(--vb-emerald-bg);
      border-color: var(--vb-emerald-border) !important;
    }
    .tier-code-pill {
      font-size: 0.7rem;
      letter-spacing: 0.05em;
    }
    .tier-code-accent {
      background-color: var(--vb-accent-tint);
      color: var(--vb-accent);
      border: 1px solid var(--vb-border-strong);
    }
    .tier-code-neutral {
      background-color: var(--vb-surface-subtle);
      color: var(--vb-ink);
      border: 1px solid var(--vb-border);
    }
  `]
})
export class FounderSubscriptionComponent implements OnInit {
  private paymentService = inject(PaymentService);
  private startupService = inject(StartupService);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);

  startups = signal<Startup[]>([]);
  selectedStartupId = signal<number | null>(null);
  plans = signal<SubscriptionPlan[]>([]);
  overview = signal<SubscriptionOverview | null>(null);
  isLoading = signal<boolean>(true);
  isSubmittingRequest = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  selectedBillingCycle = signal<'MONTHLY' | 'ANNUAL'>('MONTHLY');

  wizardPlan = signal<SubscriptionPlan | null>(null);
  wizardStep = signal<'REVIEW' | 'DETAILS' | 'CONFIRMATION'>('REVIEW');
  wizardBillingCycle = signal<'MONTHLY' | 'ANNUAL'>('MONTHLY');
  wizardError = signal<string | null>(null);
  requestConfirmation = signal<SubscriptionRequestConfirmation | null>(null);

  detailForm = {
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    startupId: null as number | null,
    gstin: ''
  };

  private pendingPlanCodeFromRoute: string | null = null;
  private autoStartFromRoute = false;

  activeSubscription = computed(() => this.overview()?.subscription || null);
  isEffectiveActive = computed(() => {
    const ov = this.overview();
    return !!ov && ov.hasActiveSubscription && ov.effectiveStatus === 'ACTIVE';
  });

  wizardBaseAmount = computed(() => {
    const plan = this.wizardPlan();
    if (!plan) return 0;
    return this.getPlanCyclePrice(plan, this.wizardBillingCycle());
  });
  wizardGstAmount = computed(() => Math.round(this.wizardBaseAmount() * 0.18 * 100) / 100);
  wizardTotalAmount = computed(() => Math.round((this.wizardBaseAmount() + this.wizardGstAmount()) * 100) / 100);
  wizardDurationLabel = computed(() =>
    this.wizardBillingCycle() === 'ANNUAL' ? '12 Months (1 Year)' : '1 Month (30 Days)'
  );

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['startupId']) {
        this.selectedStartupId.set(Number(params['startupId']));
      }
      if (params['cycle'] === 'ANNUAL' || params['cycle'] === 'MONTHLY') {
        this.selectedBillingCycle.set(params['cycle']);
      }
      if (params['plan']) {
        this.pendingPlanCodeFromRoute = String(params['plan']).toUpperCase();
      }
      this.autoStartFromRoute = params['autostart'] === '1';
    });
    this.loadData();
  }

  onSelectStartup(startupId: number): void {
    this.selectedStartupId.set(startupId);
    this.loadData(true);
  }

  loadData(clearError: boolean = true): void {
    this.isLoading.set(true);
    if (clearError) {
      this.errorMessage.set(null);
    }

    forkJoin({
      startupsRes: this.startupService.getMyStartups().pipe(catchError(() => of(null))),
      plansRes: this.paymentService.getPlans().pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ startupsRes, plansRes }) => {
        if (startupsRes?.success && startupsRes.data) {
          this.startups.set(startupsRes.data);
          if (!this.selectedStartupId() && startupsRes.data.length > 0) {
            this.selectedStartupId.set(startupsRes.data[0].id);
          }
        }
        if (plansRes?.success && plansRes.data) {
          this.plans.set(plansRes.data);
        }

        const sid = this.selectedStartupId();
        this.paymentService.getSubscriptionOverview(sid).subscribe({
          next: (ovRes) => {
            this.isLoading.set(false);
            if (ovRes.success && ovRes.data) {
              this.overview.set(ovRes.data);
            }
            if (this.pendingPlanCodeFromRoute) {
              const targetPlan = this.plans().find(p => p.code.toUpperCase() === this.pendingPlanCodeFromRoute);
              const autoStart = this.autoStartFromRoute;
              this.pendingPlanCodeFromRoute = null;
              this.autoStartFromRoute = false;
              if (targetPlan && !this.isCurrentActivePlan(targetPlan) && (autoStart || targetPlan)) {
                this.openUpgradeWizard(targetPlan);
              }
            }
          },
          error: (err) => {
            this.isLoading.set(false);
            this.errorMessage.set(err?.error?.message || 'Unable to load subscription details from server.');
          }
        });
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(err?.error?.message || 'Unable to load subscription details from server.');
      }
    });
  }

  getPlanCyclePrice(plan: SubscriptionPlan, cycle: 'MONTHLY' | 'ANNUAL' = this.selectedBillingCycle()): number {
    if (cycle === 'ANNUAL') {
      return Number(plan.priceAnnual ?? (plan.priceInr || 0) * 10);
    }
    return Number(plan.priceMonthly ?? plan.priceInr ?? 0);
  }

  isCurrentActivePlan(plan: SubscriptionPlan): boolean {
    const ov = this.overview();
    if (!ov || !ov.hasActiveSubscription || ov.effectiveStatus !== 'ACTIVE' || !ov.subscription?.plan) {
      return false;
    }
    return ov.subscription.plan.id === plan.id || ov.subscription.plan.code === plan.code;
  }

  getActionLabel(plan: SubscriptionPlan): string {
    const ov = this.overview();
    if (!ov || !ov.subscription || ov.effectiveStatus === 'NONE' || ov.effectiveStatus === 'CANCELLED') {
      return 'Request ' + plan.name;
    }
    if (ov.effectiveStatus === 'EXPIRED') {
      return ov.subscription.plan?.code === plan.code ? 'Renew ' + plan.name : 'Switch to ' + plan.name;
    }
    const currentPrice = this.getPlanCyclePrice(ov.subscription.plan, 'MONTHLY');
    const targetPrice = this.getPlanCyclePrice(plan, 'MONTHLY');
    return targetPrice > currentPrice ? 'Upgrade to ' + plan.name : 'Switch to ' + plan.name;
  }

  openUpgradeWizard(plan: SubscriptionPlan): void {
    if (this.isCurrentActivePlan(plan)) return;
    const user = this.authService.currentUser();
    this.errorMessage.set(null);
    this.wizardError.set(null);
    this.requestConfirmation.set(null);
    this.wizardPlan.set(plan);
    this.wizardBillingCycle.set(this.selectedBillingCycle());
    this.wizardStep.set('REVIEW');
    this.detailForm = {
      customerName: user?.fullName || '',
      customerEmail: user?.email || '',
      customerPhone: user?.phoneNumber || '',
      startupId: this.selectedStartupId(),
      gstin: ''
    };
  }

  switchWizardPlan(planId: number): void {
    const found = this.plans().find(p => p.id === Number(planId));
    if (found) this.wizardPlan.set(found);
  }

  closeWizard(): void {
    this.wizardPlan.set(null);
    this.wizardError.set(null);
    this.requestConfirmation.set(null);
  }

  submitRequest(): void {
    const plan = this.wizardPlan();
    if (!plan) return;

    if (!this.detailForm.customerName.trim() || !this.detailForm.customerEmail.trim() || !this.detailForm.customerPhone.trim()) {
      this.wizardError.set('Please enter Founder Name, Registered Email, and Phone Number.');
      return;
    }

    this.wizardError.set(null);
    this.isSubmittingRequest.set(true);

    this.paymentService.submitSubscriptionRequest({
      planCode: plan.code,
      planId: plan.id,
      startupId: this.detailForm.startupId,
      billingCycle: this.wizardBillingCycle(),
      customerName: this.detailForm.customerName.trim(),
      customerEmail: this.detailForm.customerEmail.trim(),
      customerPhone: this.detailForm.customerPhone.trim(),
      gstin: this.detailForm.gstin.trim() || undefined
    }).subscribe({
      next: (res) => {
        this.isSubmittingRequest.set(false);
        if (res.success && res.data) {
          this.requestConfirmation.set(res.data);
          this.wizardStep.set('CONFIRMATION');
          this.loadData(false);
        } else {
          this.wizardError.set(res.message || 'Could not submit subscription request.');
        }
      },
      error: (err) => {
        this.isSubmittingRequest.set(false);
        this.wizardError.set(err?.error?.message || 'Unable to submit subscription request.');
      }
    });
  }
}
