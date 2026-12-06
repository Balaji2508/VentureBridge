import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AdminService } from '../../../core/services/admin.service';
import { PaymentService } from '../../../core/services/payment.service';
import {
  PaymentAuditLogRecord,
  PaymentReceipt,
  SubscriptionPlan,
  SubscriptionRecord
} from '../../../core/models/payment.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

type BillingTab = 'subscriptions' | 'payments' | 'requests';

@Component({
  selector: 'app-admin-billing',
  standalone: true,
  imports: [CommonModule, FormsModule, InrCurrencyPipe, IstDatePipe, StatusBadgeComponent],
  template: `
    <div class="admin-billing-page">
      <!-- Page Header -->
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Financial &amp; Membership Governance</span>
          <h1 class="vb-page-title">Billing &amp; Subscriptions</h1>
          <p class="vb-page-subtitle">
            Manage founder membership plans, verified payment ledger, and manual payment confirmations in INR (₹)
          </p>
        </div>

        <div class="vb-segmented flex-wrap" role="tablist" aria-label="Billing tabs">
          <button
            type="button"
            role="tab"
            class="btn btn-sm"
            [class.active]="activeTab() === 'subscriptions'"
            (click)="activeTab.set('subscriptions')">
            Subscriptions ({{ subscriptions().length }})
          </button>
          <button
            type="button"
            role="tab"
            class="btn btn-sm"
            [class.active]="activeTab() === 'payments'"
            (click)="activeTab.set('payments')">
            Payment Records ({{ payments().length }})
          </button>
          <button
            type="button"
            role="tab"
            class="btn btn-sm d-inline-flex align-items-center gap-2"
            [class.active]="activeTab() === 'requests'"
            (click)="activeTab.set('requests')">
            <span>Pending Requests</span>
            @if (pendingRequests().length > 0) {
              <span class="badge bg-warning text-dark rounded-pill font-mono" style="font-size: 0.68rem;">
                {{ pendingRequests().length }}
              </span>
            }
          </button>
        </div>
      </div>

      @if (feedback()) {
        <div class="alert border-0 rounded-4 shadow-sm py-2 px-3 mb-4 small d-flex justify-content-between align-items-center"
             [ngClass]="feedback()!.type === 'error' ? 'alert-danger' : 'alert-success'">
          <span>{{ feedback()!.text }}</span>
          <button type="button" class="btn-close btn-sm" (click)="feedback.set(null)"></button>
        </div>
      }

      <!-- Top Macro Financial KPIs -->
      <div class="row g-3 mb-4">
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3">
            <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.7rem;">Active Subscriptions</small>
            <div class="fs-3 fw-bold text-success font-mono mt-1">{{ activeSubsCount() }}</div>
          </div>
        </div>
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3">
            <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.7rem;">Awaiting Payment</small>
            <div class="fs-3 fw-bold text-warning-emphasis font-mono mt-1">{{ pendingRequests().length }}</div>
          </div>
        </div>
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3">
            <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.7rem;">Confirmed Revenue</small>
            <div class="fs-3 fw-bold text-navy font-mono mt-1">{{ totalPaidRevenue() | inrCurrency }}</div>
          </div>
        </div>
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3">
            <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.7rem;">GST Collected (18%)</small>
            <div class="fs-3 fw-bold text-gold font-mono mt-1">{{ totalPaidGst() | inrCurrency }}</div>
          </div>
        </div>
      </div>

      <!-- TAB 1: SUBSCRIPTIONS & PLAN TIERS -->
      @if (activeTab() === 'subscriptions') {
        <!-- Plan Tier Summary Cards -->
        <div class="row g-3 mb-4">
          @for (plan of plans(); track plan.id) {
            <div class="col-md-4">
              <div class="vb-surface p-3 h-100 d-flex justify-content-between align-items-center gap-2 border-top border-3"
                   [style.border-top-color]="plan.code === 'GROWTH' ? 'var(--vb-accent)' : 'var(--vb-emerald)'">
                <div>
                  <div class="fw-bold text-navy">{{ plan.name }}</div>
                  <div class="small text-slate font-mono">
                    {{ (plan.priceMonthly ?? plan.priceInr) | inrCurrency }}/mo • {{ (plan.priceAnnual ?? plan.priceInr * 10) | inrCurrency }}/yr
                  </div>
                </div>
                <button type="button" class="btn btn-outline-navy btn-sm" (click)="openPlanEditModal(plan)">
                  Edit Pricing
                </button>
              </div>
            </div>
          }
        </div>

        <!-- Subscription Filters -->
        <div class="vb-surface p-3 mb-4">
          <div class="row g-3 align-items-center">
            <div class="col-md-5">
              <input
                type="text"
                class="form-control form-control-sm"
                placeholder="Search founder name, email, startup, or ref ID..."
                [(ngModel)]="subSearch" />
            </div>
            <div class="col-md-3">
              <select class="form-select form-select-sm" [(ngModel)]="subPlanFilter">
                <option value="ALL">All Plans</option>
                @for (plan of plans(); track plan.id) {
                  <option [value]="plan.code">{{ plan.name }}</option>
                }
              </select>
            </div>
            <div class="col-md-4">
              <select class="form-select form-select-sm" [(ngModel)]="subStatusFilter">
                <option value="ALL">All Subscription Statuses</option>
                <option value="ACTIVE">ACTIVE</option>
                <option value="PENDING_PAYMENT">PENDING_PAYMENT</option>
                <option value="EXPIRED">EXPIRED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Subscriptions Table -->
        <div class="vb-surface overflow-hidden">
          @if (isLoading()) {
            <div class="p-4">@for (i of [1,2,3]; track i) { <div class="vb-skeleton mb-2" style="height: 50px;"></div> }</div>
          } @else if (filteredSubscriptions().length === 0) {
            <div class="vb-empty-state">
              <h5 class="fw-semibold text-navy mb-1">No Subscription Records Found</h5>
              <p class="text-slate small mb-0">Try adjusting plan or status filters.</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table vb-table table-hover align-middle mb-0 small">
                <thead>
                  <tr>
                    <th class="ps-4">Founder &amp; Startup</th>
                    <th>Plan &amp; Cycle</th>
                    <th>Reference</th>
                    <th>Start Date</th>
                    <th>Expiry Date</th>
                    <th>Status</th>
                    <th class="text-end pe-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (s of filteredSubscriptions(); track s.id) {
                    <tr>
                      <td class="ps-4">
                        <div class="fw-bold text-navy">{{ s.userName || 'Founder #' + s.userId }}</div>
                        <div class="text-muted" style="font-size: 0.72rem;">
                          {{ s.userEmail || '' }}{{ s.startupName ? ' • ' + s.startupName : '' }}
                        </div>
                      </td>
                      <td>
                        <div class="fw-semibold text-navy">{{ s.plan.name || 'Plan' }}</div>
                        <small class="text-slate font-mono">{{ s.billingCycle }}</small>
                      </td>
                      <td class="font-mono text-slate">{{ s.requestReference || ('SUB-' + s.id) }}</td>
                      <td class="font-mono text-slate">{{ s.startDate | istDate:'date' }}</td>
                      <td class="font-mono text-slate">{{ s.endDate | istDate:'date' }}</td>
                      <td><app-status-badge [status]="s.status"></app-status-badge></td>
                      <td class="text-end pe-4">
                        <div class="d-inline-flex gap-1">
                          @if (s.status === 'PENDING_PAYMENT') {
                            <button type="button" class="btn btn-gold btn-sm" (click)="activeTab.set('requests')">
                              Verify Payment
                            </button>
                          } @else if (s.status === 'ACTIVE' || s.status === 'EXPIRED') {
                            <button type="button" class="btn btn-outline-success btn-sm" (click)="changeSubStatus(s, 'RENEW')">
                              Renew
                            </button>
                            @if (s.status === 'ACTIVE') {
                              <button type="button" class="btn btn-outline-danger btn-sm" (click)="changeSubStatus(s, 'CANCELLED')">
                                Cancel
                              </button>
                            }
                          }
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- TAB 2: PAYMENT RECORDS & AUDIT LOG -->
      @if (activeTab() === 'payments') {
        <div class="vb-surface p-3 mb-4">
          <div class="row g-3 align-items-center">
            <div class="col-md-6">
              <input
                type="text"
                class="form-control form-control-sm"
                placeholder="Search payment reference, invoice #, founder, or startup..."
                [(ngModel)]="paymentSearch" />
            </div>
            <div class="col-md-3">
              <select class="form-select form-select-sm" [(ngModel)]="paymentStatusFilter">
                <option value="ALL">All Payment Statuses</option>
                <option value="PENDING">PENDING</option>
                <option value="PAID">PAID</option>
                <option value="FAILED">FAILED</option>
                <option value="REFUNDED">REFUNDED</option>
              </select>
            </div>
            <div class="col-md-3 text-md-end small text-slate">
              Showing <strong class="font-mono text-navy">{{ filteredPayments().length }}</strong> records
            </div>
          </div>
        </div>

        <div class="vb-surface overflow-hidden mb-4">
          @if (filteredPayments().length === 0) {
            <div class="vb-empty-state">
              <h5 class="fw-semibold text-navy mb-1">No Payment Records Match Filter</h5>
              <p class="text-slate small mb-0">Submitted subscription billing requests and confirmed payments appear here.</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table vb-table table-hover align-middle mb-0 small">
                <thead>
                  <tr>
                    <th class="ps-4">Reference / Invoice</th>
                    <th>Founder &amp; Startup</th>
                    <th>Plan &amp; Cycle</th>
                    <th>Base (INR)</th>
                    <th>GST (18%)</th>
                    <th>Total (INR)</th>
                    <th>Date (IST)</th>
                    <th>Method / Verified Ref</th>
                    <th class="pe-4">Status</th>
                  </tr>
                </thead>
                <tbody>
                  @for (p of filteredPayments(); track p.transactionId) {
                    <tr>
                      <td class="ps-4">
                        <div class="fw-bold text-navy font-mono">{{ p.requestReference || p.transactionId }}</div>
                        <small class="text-muted font-mono">{{ p.invoiceNumber || p.transactionId }}</small>
                      </td>
                      <td>
                        <div class="fw-semibold text-navy">{{ p.userName || p.customerName || 'Founder' }}</div>
                        <small class="text-slate">{{ p.startupName || p.userEmail }}</small>
                      </td>
                      <td>
                        <span class="badge bg-subtle text-navy border">{{ p.planName }}</span>
                        <div class="text-muted" style="font-size: 0.7rem;">{{ p.billingCycle || 'MONTHLY' }}</div>
                      </td>
                      <td class="font-mono text-slate">{{ p.baseAmountInr | inrCurrency }}</td>
                      <td class="font-mono text-slate">{{ p.gstAmountInr | inrCurrency }}</td>
                      <td class="fw-bold text-gold font-mono">{{ p.amountInr | inrCurrency }}</td>
                      <td class="font-mono text-slate">{{ p.date | istDate:'datetime' }}</td>
                      <td>
                        @if (p.paymentMethod || p.paymentReferenceExternal) {
                          <div class="fw-semibold text-navy">{{ p.paymentMethod || 'MANUAL' }}</div>
                          <small class="font-mono text-muted">{{ p.paymentReferenceExternal }}</small>
                          @if (p.verifiedByName) {
                            <div class="text-muted" style="font-size: 0.68rem;">Verified by {{ p.verifiedByName }}</div>
                          }
                        } @else {
                          <span class="text-muted">—</span>
                        }
                      </td>
                      <td class="pe-4">
                        <div class="d-flex align-items-center gap-2">
                          <app-status-badge [status]="p.status"></app-status-badge>
                          @if (p.status === 'PAID' || p.status === 'SUCCESS') {
                            <button type="button" class="btn btn-pill-subtle btn-sm py-0 px-2" (click)="markPaymentStatus(p, 'REFUNDED')">
                              Refund
                            </button>
                          }
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

        <!-- Audit Log Table -->
        <div class="vb-surface overflow-hidden">
          <div class="p-3 border-bottom d-flex justify-content-between align-items-center">
            <h6 class="fw-semibold text-navy mb-0">Payment Verification Audit History</h6>
            <span class="small text-muted">{{ auditLogs().length }} events</span>
          </div>
          @if (auditLogs().length === 0) {
            <div class="p-4 text-center text-slate small">No audit entries recorded yet.</div>
          } @else {
            <div class="table-responsive">
              <table class="table vb-table align-middle mb-0 small">
                <thead>
                  <tr>
                    <th class="ps-4">Timestamp (IST)</th>
                    <th>Action</th>
                    <th>Actor</th>
                    <th class="pe-4">Audit Details</th>
                  </tr>
                </thead>
                <tbody>
                  @for (log of auditLogs(); track log.id) {
                    <tr>
                      <td class="ps-4 font-mono text-slate">{{ log.createdAt | istDate:'datetime' }}</td>
                      <td><span class="badge bg-subtle text-navy border font-mono">{{ log.action }}</span></td>
                      <td class="fw-semibold text-navy">{{ log.actorName || 'System' }}</td>
                      <td class="pe-4 text-slate">{{ log.details }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- TAB 3: PENDING REQUESTS (Manual Verification Queue) -->
      @if (activeTab() === 'requests') {
        <div class="vb-surface overflow-hidden">
          <div class="p-3 border-bottom d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
            <div>
              <h6 class="fw-semibold text-navy mb-0">Pending Subscription Requests</h6>
              <small class="text-slate">Confirm payment receipt independently before activating any founder subscription</small>
            </div>
          </div>

          @if (pendingRequests().length === 0) {
            <div class="vb-empty-state">
              <h5 class="fw-semibold text-navy mb-1">No Pending Subscription Requests</h5>
              <p class="text-slate small mb-0">All submitted founder upgrade requests have been processed.</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table vb-table table-hover align-middle mb-0 small">
                <thead>
                  <tr>
                    <th class="ps-4">Request Ref ID</th>
                    <th>Founder &amp; Startup</th>
                    <th>Plan &amp; Cycle</th>
                    <th>Payable Total (incl. 18% GST)</th>
                    <th>Requested (IST)</th>
                    <th>Payment Status</th>
                    <th class="text-end pe-4">Verify</th>
                  </tr>
                </thead>
                <tbody>
                  @for (req of pendingRequests(); track req.transactionId) {
                    <tr>
                      <td class="ps-4">
                        <div class="fw-bold text-navy font-mono">{{ req.requestReference || req.transactionId }}</div>
                        <small class="text-muted font-mono">{{ req.transactionId }}</small>
                      </td>
                      <td>
                        <div class="fw-bold text-navy">{{ req.userName || req.customerName || 'Founder' }}</div>
                        <div class="text-muted" style="font-size: 0.72rem;">
                          {{ req.userEmail || req.customerEmail }}{{ req.startupName ? ' • ' + req.startupName : '' }}
                        </div>
                      </td>
                      <td>
                        <div class="fw-semibold text-navy">{{ req.planName }}</div>
                        <small class="text-slate font-mono">{{ req.billingCycle || 'MONTHLY' }}</small>
                      </td>
                      <td>
                        <div class="fw-bold text-gold font-mono">{{ req.amountInr | inrCurrency }}</div>
                        <small class="text-muted font-mono">Base {{ req.baseAmountInr | inrCurrency }} + GST {{ req.gstAmountInr | inrCurrency }}</small>
                      </td>
                      <td class="font-mono text-slate">{{ req.date | istDate:'datetime' }}</td>
                      <td><app-status-badge status="PENDING"></app-status-badge></td>
                      <td class="text-end pe-4">
                        <div class="d-inline-flex gap-1">
                          <button type="button" class="btn btn-gold btn-sm px-3" (click)="openConfirmModal(req)">
                            Record Payment &amp; Activate
                          </button>
                          <button type="button" class="btn btn-outline-danger btn-sm" (click)="markPaymentStatus(req, 'FAILED')">
                            Mark Failed
                          </button>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- MANUAL PAYMENT CONFIRMATION MODAL -->
      @if (activeConfirmTx(); as tx) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 540px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="font-serif fw-bold text-navy mb-0">Confirm Payment Receipt</h5>
              <button type="button" class="btn-close" (click)="activeConfirmTx.set(null)"></button>
            </div>

            <div class="vb-subtle-card p-3 rounded-3 border small mb-3">
              <div class="d-flex justify-content-between mb-1">
                <span class="text-slate">Request Ref:</span>
                <strong class="font-mono text-navy">{{ tx.requestReference || tx.transactionId }}</strong>
              </div>
              <div class="d-flex justify-content-between mb-1">
                <span class="text-slate">Founder / Startup:</span>
                <strong class="text-navy">{{ tx.userName }} {{ tx.startupName ? '— ' + tx.startupName : '' }}</strong>
              </div>
              <div class="d-flex justify-content-between mb-1">
                <span class="text-slate">Plan &amp; Cycle:</span>
                <strong class="text-navy">{{ tx.planName }} ({{ tx.billingCycle || 'MONTHLY' }})</strong>
              </div>
              <div class="d-flex justify-content-between pt-2 border-top mt-1">
                <strong class="text-navy">Amount Verified:</strong>
                <strong class="text-gold fs-6 font-mono">{{ tx.amountInr | inrCurrency }}</strong>
              </div>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Payment Method <span class="text-danger">*</span></label>
              <select class="form-select" [(ngModel)]="confirmForm.paymentMethod">
                <option value="UPI">UPI Transfer</option>
                <option value="NEFT_RTGS">NEFT / RTGS / IMPS</option>
                <option value="BANK_TRANSFER">Direct Bank Transfer</option>
                <option value="CHEQUE_DD">Cheque / Demand Draft</option>
                <option value="OTHER">Other Verified Channel</option>
              </select>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Payment Reference / UTR / Transaction ID <span class="text-danger">*</span></label>
              <input type="text" class="form-control font-mono" [(ngModel)]="confirmForm.paymentReference" placeholder="e.g. UTR429810384912" />
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Verification Notes (Optional)</label>
              <textarea rows="2" class="form-control" [(ngModel)]="confirmForm.notes" placeholder="Bank statement match or receipt confirmation notes..."></textarea>
            </div>

            <div class="form-check mb-3 small">
              <input class="form-check-input" type="checkbox" id="explicitAdminConfirmCheck" [(ngModel)]="confirmForm.acknowledged" />
              <label class="form-check-label text-navy fw-medium" for="explicitAdminConfirmCheck">
                I confirm receipt of {{ tx.amountInr | inrCurrency }} and authorize marking this payment PAID and activating the subscription.
              </label>
            </div>

            @if (confirmError()) {
              <div class="alert alert-danger py-2 px-3 small mb-3">{{ confirmError() }}</div>
            }

            <div class="d-flex justify-content-end gap-2 pt-3 border-top">
              <button type="button" class="btn btn-pill-subtle px-3" (click)="activeConfirmTx.set(null)">Cancel</button>
              <button
                type="button"
                class="btn btn-success rounded-pill px-4"
                [disabled]="isConfirming()"
                (click)="submitConfirmPayment()">
                {{ isConfirming() ? 'Confirming...' : 'Confirm Payment & Activate' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- EDIT PLAN PRICING MODAL -->
      @if (activePlanToEdit()) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 460px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="font-serif fw-bold text-navy mb-0">Edit Tier: {{ activePlanToEdit()!.name }}</h5>
              <button type="button" class="btn-close" (click)="activePlanToEdit.set(null)"></button>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Monthly Price (INR ₹)</label>
              <input type="number" class="form-control" [(ngModel)]="editMonthly" />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Annual Price (INR ₹)</label>
              <input type="number" class="form-control" [(ngModel)]="editAnnual" />
            </div>
            <div class="d-flex justify-content-end gap-2 pt-3 border-top">
              <button type="button" class="btn btn-pill-subtle px-3" (click)="activePlanToEdit.set(null)">Cancel</button>
              <button type="button" class="btn btn-gold px-4" (click)="savePlanPricing()">Save Pricing</button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminBillingComponent implements OnInit {
  private adminService = inject(AdminService);
  private paymentService = inject(PaymentService);
  private route = inject(ActivatedRoute);

  activeTab = signal<BillingTab>('subscriptions');
  plans = signal<SubscriptionPlan[]>([]);
  subscriptions = signal<SubscriptionRecord[]>([]);
  payments = signal<PaymentReceipt[]>([]);
  pendingRequests = signal<PaymentReceipt[]>([]);
  auditLogs = signal<PaymentAuditLogRecord[]>([]);
  isLoading = signal(true);
  feedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  subSearch = '';
  subPlanFilter = 'ALL';
  subStatusFilter = 'ALL';

  paymentSearch = '';
  paymentStatusFilter = 'ALL';

  activeConfirmTx = signal<PaymentReceipt | null>(null);
  confirmForm = {
    paymentMethod: 'UPI',
    paymentReference: '',
    notes: '',
    acknowledged: false
  };
  confirmError = signal<string | null>(null);
  isConfirming = signal(false);

  activePlanToEdit = signal<SubscriptionPlan | null>(null);
  editMonthly = 0;
  editAnnual = 0;

  activeSubsCount = computed(() => this.subscriptions().filter(s => s.status === 'ACTIVE').length);
  totalPaidRevenue = computed(() =>
    this.payments()
      .filter(p => p.status === 'PAID' || p.status === 'SUCCESS')
      .reduce((acc, p) => acc + (p.amountInr || 0), 0)
  );
  totalPaidGst = computed(() =>
    this.payments()
      .filter(p => p.status === 'PAID' || p.status === 'SUCCESS')
      .reduce((acc, p) => acc + (p.gstAmountInr || 0), 0)
  );

  filteredSubscriptions = computed(() => {
    const q = this.subSearch.trim().toLowerCase();
    return this.subscriptions().filter(s => {
      if (this.subPlanFilter !== 'ALL' && s.plan?.code !== this.subPlanFilter) return false;
      if (this.subStatusFilter !== 'ALL' && s.status !== this.subStatusFilter) return false;
      if (!q) return true;
      return (
        (s.userName || '').toLowerCase().includes(q) ||
        (s.userEmail || '').toLowerCase().includes(q) ||
        (s.startupName || '').toLowerCase().includes(q) ||
        (s.requestReference || '').toLowerCase().includes(q)
      );
    });
  });

  filteredPayments = computed(() => {
    const q = this.paymentSearch.trim().toLowerCase();
    return this.payments().filter(p => {
      if (this.paymentStatusFilter !== 'ALL') {
        const st = (p.status || '').toUpperCase();
        if (this.paymentStatusFilter === 'PAID') {
          if (st !== 'PAID' && st !== 'SUCCESS') return false;
        } else if (st !== this.paymentStatusFilter) {
          return false;
        }
      }
      if (!q) return true;
      return (
        (p.transactionId || '').toLowerCase().includes(q) ||
        (p.invoiceNumber || '').toLowerCase().includes(q) ||
        (p.requestReference || '').toLowerCase().includes(q) ||
        (p.userName || '').toLowerCase().includes(q) ||
        (p.startupName || '').toLowerCase().includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const tab = String(params['tab'] || '').toLowerCase();
      if (tab === 'payments') this.activeTab.set('payments');
      else if (tab === 'requests') this.activeTab.set('requests');
      else if (tab === 'subscriptions') this.activeTab.set('subscriptions');
    });
    this.loadAll();
  }

  loadAll(): void {
    this.isLoading.set(true);
    forkJoin({
      plans: this.paymentService.getPlans().pipe(catchError(() => of(null))),
      subs: this.adminService.getAllSubscriptions().pipe(catchError(() => of(null))),
      payments: this.adminService.getRecentPayments(200).pipe(catchError(() => of(null))),
      pending: this.adminService.getPendingPaymentRequests().pipe(catchError(() => of(null))),
      logs: this.adminService.getPaymentAuditLogs().pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ plans, subs, payments, pending, logs }) => {
        this.isLoading.set(false);
        if (plans?.success && plans.data) this.plans.set(plans.data);
        if (subs?.success && subs.data) this.subscriptions.set(subs.data);
        if (payments?.success && payments.data) this.payments.set(payments.data);
        if (pending?.success && pending.data) this.pendingRequests.set(pending.data);
        if (logs?.success && logs.data) this.auditLogs.set(logs.data);
      },
      error: () => this.isLoading.set(false)
    });
  }

  openConfirmModal(tx: PaymentReceipt): void {
    this.activeConfirmTx.set(tx);
    this.confirmForm = {
      paymentMethod: 'UPI',
      paymentReference: '',
      notes: '',
      acknowledged: false
    };
    this.confirmError.set(null);
  }

  submitConfirmPayment(): void {
    const tx = this.activeConfirmTx();
    if (!tx?.id) return;
    if (!this.confirmForm.paymentReference.trim()) {
      this.confirmError.set('Please enter the external Payment Reference / UTR number.');
      return;
    }
    if (!this.confirmForm.acknowledged) {
      this.confirmError.set('Please confirm that you have verified receipt of the payment.');
      return;
    }

    this.confirmError.set(null);
    this.isConfirming.set(true);

    this.adminService.confirmManualPayment(tx.id, {
      paymentMethod: this.confirmForm.paymentMethod,
      paymentReference: this.confirmForm.paymentReference.trim(),
      notes: this.confirmForm.notes.trim() || undefined
    }).subscribe({
      next: (res) => {
        this.isConfirming.set(false);
        this.activeConfirmTx.set(null);
        this.feedback.set({
          type: 'success',
          text: `Payment confirmed as PAID (${res.data?.invoiceNumber || tx.transactionId}) and subscription activated.`
        });
        this.loadAll();
      },
      error: (err) => {
        this.isConfirming.set(false);
        this.confirmError.set(err?.error?.message || 'Unable to confirm payment.');
      }
    });
  }

  markPaymentStatus(tx: PaymentReceipt, status: 'FAILED' | 'REFUNDED'): void {
    if (!tx.id) return;
    const promptMsg = status === 'REFUNDED'
      ? `Mark payment ${tx.transactionId} as REFUNDED and cancel linked subscription?`
      : `Mark payment ${tx.transactionId} as FAILED?`;
    if (!confirm(promptMsg)) return;

    this.adminService.updatePaymentStatus(tx.id, status, `Marked ${status} by Admin`).subscribe({
      next: () => {
        this.feedback.set({ type: 'success', text: `Payment ${tx.transactionId} updated to ${status}.` });
        this.loadAll();
      },
      error: (err) => {
        this.feedback.set({ type: 'error', text: err?.error?.message || `Could not update payment status.` });
      }
    });
  }

  changeSubStatus(sub: SubscriptionRecord, action: 'RENEW' | 'CANCELLED'): void {
    const verb = action === 'RENEW' ? 'renew' : 'cancel';
    if (!confirm(`Confirm action to ${verb} subscription #${sub.id} (${sub.plan?.name})?`)) return;
    this.adminService.updateSubscriptionStatus(sub.id, action).subscribe({
      next: () => {
        this.feedback.set({ type: 'success', text: `Subscription #${sub.id} updated (${action}).` });
        this.loadAll();
      },
      error: (err) => {
        this.feedback.set({ type: 'error', text: err?.error?.message || 'Unable to update subscription status.' });
      }
    });
  }

  openPlanEditModal(plan: SubscriptionPlan): void {
    this.activePlanToEdit.set(plan);
    this.editMonthly = Number(plan.priceMonthly ?? plan.priceInr ?? 0);
    this.editAnnual = Number(plan.priceAnnual ?? this.editMonthly * 10);
  }

  savePlanPricing(): void {
    const plan = this.activePlanToEdit();
    if (!plan) return;
    this.adminService.updatePlanPricing(plan.id, this.editMonthly, this.editAnnual).subscribe({
      next: () => {
        this.activePlanToEdit.set(null);
        this.feedback.set({ type: 'success', text: `${plan.name} INR pricing updated.` });
        this.loadAll();
      },
      error: (err) => {
        this.feedback.set({ type: 'error', text: err?.error?.message || 'Unable to update plan pricing.' });
      }
    });
  }
}
