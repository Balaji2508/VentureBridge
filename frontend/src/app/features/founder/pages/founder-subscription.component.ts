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
  PaymentReceipt,
  PaymentVerifyRequest,
  RazorpayOrderResponse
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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <span class="badge-gold-subtle mb-2 d-inline-block">Founder Membership</span>
          <h2 class="font-serif fw-bold text-navy mb-1">Subscription & Membership Plans</h2>
          <p class="text-slate small mb-0">
            Manage your VentureBridge membership tier, investor deal room access, and statutory GST-compliant Razorpay billing
          </p>
        </div>
        <div class="mt-3 mt-md-0 d-flex align-items-center gap-2">
          <a routerLink="/founder/payments" class="btn btn-outline-navy btn-sm px-3 py-2 rounded-pill">
            🧾 Payment History & Invoices
          </a>
        </div>
      </div>

      <!-- Error / Warning Banners -->
      @if (errorMessage()) {
        <div class="alert alert-danger border-0 shadow-sm rounded-4 p-3 mb-4 d-flex justify-content-between align-items-center">
          <div class="small">
            <strong>Payment Notice:</strong> {{ errorMessage() }}
          </div>
          <button type="button" class="btn-close btn-sm" (click)="errorMessage.set(null)"></button>
        </div>
      }

      <!-- Loading State -->
      @if (isLoading()) {
        <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white mb-4">
          <div class="spinner-border text-gold mx-auto" role="status"></div>
          <p class="text-slate small mt-3 mb-0">Syncing live subscription status and INR plans...</p>
        </div>
      } @else {
        <!-- Top Compact Subscription Status Banner -->
        <div class="card border-0 shadow-sm rounded-4 p-3 mb-4 vb-dash-card"
             [style.border-left]="(isEffectiveActive() ? '4px solid var(--color-gold)' : (overview()?.effectiveStatus === 'EXPIRED' ? '4px solid #ef4444' : '4px solid #64748b')) + ' !important'">
          <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
            <div class="d-flex align-items-center gap-3">
              @if (isEffectiveActive() && (activeSubscription() || overview()?.subscription); as curSub) {
                <div class="badge rounded-pill bg-gold-subtle text-dark border px-3 py-2 fw-bold" style="font-size: 0.72rem;">
                  ★ ACTIVE PLAN
                </div>
                <div>
                  <h5 class="fw-bold text-navy mb-0">
                    Your Current Plan: {{ curSub.plan.name }}
                  </h5>
                  <span class="text-slate small">
                    Status: <strong class="text-success">{{ overview()?.effectiveStatus || 'ACTIVE' }}</strong>
                    • Valid through: <strong>{{ curSub.endDate | istDate:'date' }}</strong>
                    • {{ curSub.billingCycle || 'MONTHLY' }} Billing
                  </span>
                </div>
              } @else if (overview()?.effectiveStatus === 'EXPIRED') {
                <div class="badge rounded-pill bg-danger-subtle text-danger border border-danger-subtle px-3 py-2 small">
                  EXPIRED
                </div>
                <div>
                  <h5 class="fw-bold text-navy mb-0">Your subscription has expired.</h5>
                  <span class="text-slate small">
                    Expired on {{ overview()?.subscription?.endDate | istDate:'date' }}. Choose a plan below to renew membership.
                  </span>
                </div>
              } @else {
                <div class="badge rounded-pill bg-light text-muted border px-3 py-2 small">
                  NO ACTIVE TIER
                </div>
                <div>
                  <h5 class="fw-bold text-navy mb-0">You currently have no active subscription.</h5>
                  <span class="text-slate small">
                    Choose a verified membership tier below to unlock founder deal room features.
                  </span>
                </div>
              }
            </div>

            <div class="d-flex align-items-center gap-2">
              <span class="badge bg-light text-navy border px-3 py-2 rounded-pill small">
                UPI • Cards • NetBanking via Razorpay
              </span>
            </div>
          </div>
        </div>

        <!-- Plans Toolbar & Billing Cycle Selector -->
        <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-3 mb-3">
          <div>
            <h5 class="fw-bold text-navy mb-0">Available Membership Tiers (INR + 18% GST)</h5>
            <span class="text-slate small">All amounts displayed in Indian Rupees (₹)</span>
          </div>

          <div class="btn-group rounded-pill p-1 bg-white border shadow-sm" role="group" aria-label="Billing cycle toggle">
            <button
              type="button"
              class="btn btn-sm rounded-pill px-3 fw-semibold"
              [ngClass]="selectedBillingCycle() === 'MONTHLY' ? 'btn-navy text-white' : 'btn-light text-slate border-0'"
              (click)="selectedBillingCycle.set('MONTHLY')">
              Monthly Billing
            </button>
            <button
              type="button"
              class="btn btn-sm rounded-pill px-3 fw-semibold"
              [ngClass]="selectedBillingCycle() === 'ANNUAL' ? 'btn-gold text-white' : 'btn-light text-slate border-0'"
              (click)="selectedBillingCycle.set('ANNUAL')">
              Annual (Save 17%)
            </button>
          </div>
        </div>

        <!-- Plans Grid -->
        <div class="row g-4 mb-4">
          @for (plan of plans(); track plan.id) {
            <div class="col-md-4">
              <div
                class="card h-100 rounded-4 shadow-sm p-4 vb-dash-card d-flex flex-column justify-content-between plan-card"
                [class.current-active-card]="isCurrentActivePlan(plan)"
                [class.featured-card]="!isCurrentActivePlan(plan) && plan.code === 'GROWTH'">
                <div>
                  <!-- Top Badges -->
                  <div class="d-flex justify-content-between align-items-center mb-2">
                    <span
                      class="badge rounded-pill px-3 py-1 text-uppercase fw-bold"
                      [ngClass]="plan.code === 'GROWTH' || isCurrentActivePlan(plan) ? 'bg-gold-subtle text-gold-dark border' : 'bg-light text-navy border'"
                      style="font-size: 0.7rem; letter-spacing: 0.05em;">
                      {{ plan.code }}
                    </span>

                    @if (isCurrentActivePlan(plan)) {
                      <span class="badge rounded-pill bg-success text-white px-3 py-1 fw-bold" style="font-size: 0.7rem;">
                        ✓ CURRENT PLAN
                      </span>
                    } @else if (plan.code === 'GROWTH') {
                      <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill small">
                        Most Popular
                      </span>
                    }
                  </div>

                  <h4 class="font-serif fw-bold text-navy mb-1">{{ plan.name }}</h4>
                  <p class="text-slate small mb-3">{{ plan.description }}</p>

                  <!-- Pricing Display in INR -->
                  <div class="p-3 rounded-3 mb-3" style="background-color: var(--color-bg-secondary);">
                    <div class="d-flex align-items-baseline gap-1">
                      <span class="fs-2 fw-bold text-navy">{{ getPlanCyclePrice(plan, selectedBillingCycle()) | inrCurrency }}</span>
                      <span class="text-muted small"> / {{ selectedBillingCycle() === 'ANNUAL' ? 'year' : 'month' }}</span>
                    </div>
                    <div class="text-muted small" style="font-size: 0.74rem;">
                      + 18% GST ({{ (getPlanCyclePrice(plan, selectedBillingCycle()) * 0.18) | inrCurrency }}) =
                      <strong class="text-navy">{{ (getPlanCyclePrice(plan, selectedBillingCycle()) * 1.18) | inrCurrency }} total</strong>
                    </div>
                  </div>

                  <!-- Active Subscription Dates inside the Current Plan Card -->
                  @if (isCurrentActivePlan(plan) && activeSubscription(); as sub) {
                    <div class="p-3 rounded-3 mb-3 border border-success-subtle" style="background-color: #ECFDF5;">
                      <div class="d-flex justify-content-between align-items-center mb-1 small">
                        <span class="text-success fw-semibold">Status:</span>
                        <app-status-badge [status]="sub.status"></app-status-badge>
                      </div>
                      <div class="d-flex justify-content-between small text-navy mb-1">
                        <span class="text-slate">Started:</span>
                        <strong>{{ sub.startDate | istDate:'date' }}</strong>
                      </div>
                      <div class="d-flex justify-content-between small text-navy">
                        <span class="text-slate">Valid Until:</span>
                        <strong>{{ sub.endDate | istDate:'date' }}</strong>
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

                <!-- Card Footer: HIDDEN ACTION BUTTON for Current Active Plan! -->
                @if (!isCurrentActivePlan(plan)) {
                  <div class="mt-auto pt-3 border-top">
                    <button
                      type="button"
                      class="btn w-100 rounded-pill py-2 fw-semibold"
                      [ngClass]="plan.code === 'GROWTH' ? 'btn-gold' : 'btn-outline-navy'"
                      (click)="openConfirmModal(plan)"
                      [disabled]="isProcessingPayment()">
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
              <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white">
                <div class="fs-1 text-gold mb-2">📋</div>
                <h5 class="fw-bold text-navy">No Subscription Plans Available</h5>
                <p class="text-slate small mb-0">Subscription plans are currently being configured by the platform administrator.</p>
              </div>
            </div>
          }
        </div>
      }

      <!-- Plan Change / Upgrade Confirmation Modal -->
      @if (planPendingConfirmation) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 520px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="font-serif fw-bold text-navy mb-0">Confirm Subscription Selection</h5>
              <button type="button" class="btn-close" (click)="planPendingConfirmation = null"></button>
            </div>

            <p class="text-slate small mb-3">
              @if (isEffectiveActive() && activeSubscription(); as cur) {
                You are about to change your plan from <strong>{{ cur.plan.name }}</strong> to
                <strong>{{ planPendingConfirmation.name }}</strong> ({{ selectedBillingCycle() }}).
              } @else {
                You are subscribing to the <strong>{{ planPendingConfirmation.name }}</strong> ({{ selectedBillingCycle() }}).
              }
              Your subscription will update only after server-side Razorpay verification completes.
            </p>

            <div class="p-3 rounded-3 mb-4 small" style="background-color: var(--color-bg-secondary);">
              <div class="d-flex justify-content-between mb-1">
                <span class="text-slate">Selected Plan:</span>
                <strong class="text-navy">{{ planPendingConfirmation.name }} ({{ selectedBillingCycle() }})</strong>
              </div>
              <div class="d-flex justify-content-between mb-1">
                <span class="text-slate">Base Price:</span>
                <span class="text-navy fw-semibold">{{ getPlanCyclePrice(planPendingConfirmation, selectedBillingCycle()) | inrCurrency }}</span>
              </div>
              <div class="d-flex justify-content-between mb-2">
                <span class="text-slate">IGST (18%):</span>
                <span class="text-navy fw-semibold">{{ (getPlanCyclePrice(planPendingConfirmation, selectedBillingCycle()) * 0.18) | inrCurrency }}</span>
              </div>
              <div class="d-flex justify-content-between pt-2 border-top">
                <strong class="text-navy">Total Payable (INR):</strong>
                <strong class="fs-6 text-gold">{{ (getPlanCyclePrice(planPendingConfirmation, selectedBillingCycle()) * 1.18) | inrCurrency }}</strong>
              </div>
            </div>

            <div class="d-flex justify-content-end gap-2">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="planPendingConfirmation = null">
                Cancel
              </button>
              <button
                type="button"
                class="btn btn-gold py-2 px-4"
                (click)="proceedWithSelectedPlan()"
                [disabled]="isProcessingPayment()">
                @if (isProcessingPayment()) {
                  Creating Order...
                } @else if (getPlanCyclePrice(planPendingConfirmation, selectedBillingCycle()) <= 0) {
                  Confirm &amp; Activate Free Plan
                } @else {
                  Proceed to Pay ₹{{ (getPlanCyclePrice(planPendingConfirmation, selectedBillingCycle()) * 1.18).toFixed(2) }}
                }
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Tax Invoice Receipt Modal -->
      @if (paymentReceipt) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 560px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <div class="d-flex align-items-center gap-2">
                <span class="fs-4">🎉</span>
                <h5 class="font-serif fw-bold text-navy mb-0">Payment Verified & Plan Activated</h5>
              </div>
              <button type="button" class="btn-close" (click)="paymentReceipt = null"></button>
            </div>

            <p class="text-slate small mb-3">
              Server-side payment verification succeeded. Your subscription is now active and your GST invoice has been generated.
            </p>

            <div class="p-3 bg-light rounded-3 mb-3 small">
              <div class="d-flex justify-content-between mb-1">
                <span class="text-muted">Tax Invoice No:</span>
                <strong class="text-navy font-monospace">{{ paymentReceipt.invoiceNumber }}</strong>
              </div>
              <div class="d-flex justify-content-between mb-1">
                <span class="text-muted">Transaction ID:</span>
                <span class="font-monospace text-slate">{{ paymentReceipt.transactionId }}</span>
              </div>
              <div class="d-flex justify-content-between mb-1">
                <span class="text-muted">Plan Activated:</span>
                <span class="text-gold fw-semibold">{{ paymentReceipt.planName }}</span>
              </div>
              <div class="d-flex justify-content-between mb-1">
                <span class="text-muted">Platform GSTIN:</span>
                <code>{{ paymentReceipt.gstNumber }}</code>
              </div>
              <div class="d-flex justify-content-between pt-2 border-top mt-2">
                <span class="fw-bold text-navy">Total Paid (Incl. 18% GST):</span>
                <strong class="fs-6 text-navy">{{ paymentReceipt.amountInr | inrCurrency }}</strong>
              </div>
            </div>

            <div class="d-flex justify-content-end gap-2 pt-2 border-top">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="paymentReceipt = null">Done</button>
              <a routerLink="/founder/payments" class="btn btn-gold py-2 px-4" (click)="paymentReceipt = null">
                View All Invoices 🧾
              </a>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .plan-card {
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      border: 1px solid var(--border-light) !important;
    }
    .plan-card:hover {
      transform: translateY(-3px);
      box-shadow: var(--shadow-md) !important;
    }
    .featured-card {
      border: 2px solid rgba(197, 138, 40, 0.55) !important;
    }
    .current-active-card {
      border: 2px solid #059669 !important;
      background: linear-gradient(180deg, #ffffff 0%, #f9fdfb 100%);
    }
    .text-gold-dark {
      color: var(--color-gold-dark);
    }
    .btn-navy {
      background-color: var(--color-text-navy);
      border-color: var(--color-text-navy);
      color: #ffffff;
    }
    @media (min-width: 992px) {
      .border-lg-start {
        border-left: 1px solid var(--border-light) !important;
      }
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
  isProcessingPayment = signal<boolean>(false);
  errorMessage = signal<string | null>(null);
  selectedBillingCycle = signal<'MONTHLY' | 'ANNUAL'>('MONTHLY');

  planPendingConfirmation: SubscriptionPlan | null = null;
  selectedPlanForOrder: SubscriptionPlan | null = null;
  paymentReceipt: PaymentReceipt | null = null;

  private pendingPlanCodeFromRoute: string | null = null;
  private autoStartFromRoute = false;

  activeSubscription = computed(() => this.overview()?.subscription || null);
  isEffectiveActive = computed(() => {
    const ov = this.overview();
    return !!ov && ov.hasActiveSubscription && ov.effectiveStatus === 'ACTIVE';
  });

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
            if (this.autoStartFromRoute && this.pendingPlanCodeFromRoute) {
              const targetPlan = this.plans().find(p => p.code.toUpperCase() === this.pendingPlanCodeFromRoute);
              this.autoStartFromRoute = false;
              this.pendingPlanCodeFromRoute = null;
              if (targetPlan && !this.isCurrentActivePlan(targetPlan)) {
                this.openConfirmModal(targetPlan);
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
      return 'Subscribe to ' + plan.name;
    }
    if (ov.effectiveStatus === 'EXPIRED') {
      return ov.subscription.plan?.code === plan.code ? 'Renew Expired Plan' : 'Subscribe & Switch Plan';
    }
    const currentPrice = this.getPlanCyclePrice(ov.subscription.plan, 'MONTHLY');
    const targetPrice = this.getPlanCyclePrice(plan, 'MONTHLY');
    return targetPrice > currentPrice ? 'Upgrade to ' + plan.name : 'Switch to ' + plan.name;
  }

  openConfirmModal(plan: SubscriptionPlan): void {
    if (this.isCurrentActivePlan(plan)) return;
    this.errorMessage.set(null);
    this.planPendingConfirmation = plan;
  }

  proceedWithSelectedPlan(): void {
    const plan = this.planPendingConfirmation;
    if (!plan) return;
    if (this.getPlanCyclePrice(plan, this.selectedBillingCycle()) <= 0) {
      this.isProcessingPayment.set(true);
      this.errorMessage.set(null);
      this.paymentService.activateFreePlan(plan.code, this.selectedBillingCycle(), this.selectedStartupId()).subscribe({
        next: () => {
          this.isProcessingPayment.set(false);
          this.planPendingConfirmation = null;
          this.loadData(true);
        },
        error: (err) => {
          this.isProcessingPayment.set(false);
          this.planPendingConfirmation = null;
          this.errorMessage.set(err?.error?.message || 'Failed to activate free plan.');
        }
      });
      return;
    }
    this.proceedToRazorpay();
  }

  proceedToRazorpay(): void {
    const plan = this.planPendingConfirmation;
    if (!plan) return;

    this.isProcessingPayment.set(true);
    this.errorMessage.set(null);

    this.paymentService.createOrder(plan.id, this.selectedBillingCycle(), plan.code, this.selectedStartupId()).subscribe({
      next: (res) => {
        this.planPendingConfirmation = null;
        if (res.success && res.data) {
          const order = res.data;
          this.selectedPlanForOrder = plan;

          this.paymentService.openCheckout(
            order,
            (verifyReq) => this.verifyOrder({
              ...verifyReq,
              planCode: plan.code,
              startupId: order.startupId ?? this.selectedStartupId()
            }),
            () => this.recordCancelledOrFailedOrder(
              order.orderId,
              'Payment checkout was cancelled before completion. No subscription was activated — you may retry anytime.'
            ),
            (reason) => this.recordCancelledOrFailedOrder(
              order.orderId,
              reason || 'Payment failed at Razorpay gateway. Subscription was not activated.'
            )
          );
        } else {
          this.isProcessingPayment.set(false);
          this.errorMessage.set(res.message || 'Could not initiate payment order.');
        }
      },
      error: (err) => {
        this.isProcessingPayment.set(false);
        this.planPendingConfirmation = null;
        this.errorMessage.set(err?.error?.message || 'Failed to create Razorpay order on server.');
      }
    });
  }

  private recordCancelledOrFailedOrder(orderId: string, notice: string): void {
    this.paymentService.markPaymentFailed(orderId).subscribe({
      next: () => {
        this.isProcessingPayment.set(false);
        this.selectedPlanForOrder = null;
        this.errorMessage.set(notice);
        this.loadData(false);
      },
      error: () => {
        this.isProcessingPayment.set(false);
        this.selectedPlanForOrder = null;
        this.errorMessage.set(notice);
        this.loadData(false);
      }
    });
  }

  private verifyOrder(verifyReq: PaymentVerifyRequest): void {
    this.isProcessingPayment.set(true);
    this.paymentService.verifyPayment(verifyReq).subscribe({
      next: (vRes) => {
        this.isProcessingPayment.set(false);
        this.selectedPlanForOrder = null;
        if (vRes.success && vRes.data) {
          this.paymentReceipt = vRes.data;
          this.loadData(true);
        } else {
          this.errorMessage.set(vRes.message || 'Server payment verification failed.');
          this.loadData(false);
        }
      },
      error: (err) => {
        this.isProcessingPayment.set(false);
        this.selectedPlanForOrder = null;
        this.errorMessage.set(err?.error?.message || 'Payment verification failed on server. Subscription was not activated.');
        this.loadData(false);
      }
    });
  }
}
