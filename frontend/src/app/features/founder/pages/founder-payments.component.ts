import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PaymentService } from '../../../core/services/payment.service';
import { StartupService } from '../../../core/services/startup.service';
import { AuthService } from '../../../core/services/auth.service';
import { PaymentReceipt } from '../../../core/models/payment.models';
import { Startup } from '../../../core/models/startup.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-founder-payments',
  standalone: true,
  imports: [CommonModule, FormsModule, InrCurrencyPipe, IstDatePipe],
  template: `
    <div class="founder-payments-page">
      <!-- Page Header -->
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Billing &amp; GST Invoices</div>
          <h1 class="vb-page-title">Payment History &amp; Tax Invoices</h1>
          <p class="vb-page-subtitle">Subscription payment requests, confirmed transactions, and GST invoices in INR</p>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-2">
          @if (startups().length > 0) {
            <select
              class="form-select form-select-sm"
              style="width: 220px;"
              [ngModel]="selectedStartupId()"
              (ngModelChange)="onFilterStartup($event)">
              <option [ngValue]="null">All Startups</option>
              @for (s of startups(); track s.id) {
                <option [ngValue]="s.id">{{ s.name }}</option>
              }
            </select>
          }
          @if (payments().length > 0) {
            <button type="button" class="btn btn-gold btn-sm" (click)="exportCsvStatement()">
              Export CSV
            </button>
          }
        </div>
      </div>

      @if (exportMessage()) {
        <div class="alert alert-info border rounded-3 py-2 px-3 mb-3 small d-flex justify-content-between align-items-center">
          <span>{{ exportMessage() }}</span>
          <button type="button" class="btn-close btn-sm" (click)="exportMessage.set(null)"></button>
        </div>
      }

      <!-- KPI Summary Cards -->
      <div class="row g-3 mb-4">
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3 h-100">
            <span class="text-muted small fw-medium">Invoices Issued</span>
            <h3 class="fw-bold text-navy mb-0 mt-1 tabular-nums">{{ verifiedInvoicesCount() }}</h3>
            <span class="text-muted" style="font-size: 0.72rem;">Verified paid orders</span>
          </div>
        </div>
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3 h-100">
            <span class="text-muted small fw-medium">Total Paid</span>
            <h3 class="fw-bold text-navy mb-0 mt-1 tabular-nums">{{ totalPaid() | inrCurrency }}</h3>
            <span class="text-muted" style="font-size: 0.72rem;">Includes 18% GST</span>
          </div>
        </div>
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3 h-100">
            <span class="text-muted small fw-medium">Failed Attempts</span>
            <h3 class="fw-bold text-danger mb-0 mt-1 tabular-nums">{{ failedCount() }}</h3>
            <span class="text-muted" style="font-size: 0.72rem;">Declined or cancelled</span>
          </div>
        </div>
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3 h-100">
            <span class="text-muted small fw-medium">Platform GSTIN</span>
            <div class="fw-bold text-gold mt-2 font-monospace small">29AABCV2026B1Z5</div>
            <span class="text-muted" style="font-size: 0.72rem;">Karnataka Jurisdiction</span>
          </div>
        </div>
      </div>

      <!-- Transactions Table -->
      <div class="vb-surface overflow-hidden">
        <div class="px-4 py-3 border-bottom d-flex justify-content-between align-items-center">
          <h6 class="fw-semibold text-navy mb-0">Payment Transactions</h6>
        </div>

        @if (isLoading()) {
          <div class="text-center py-5">
            <div class="spinner-border spinner-border-sm text-gold" role="status"></div>
            <div class="text-muted mt-2 small">Loading payment records...</div>
          </div>
        } @else if (payments().length === 0) {
          <div class="vb-empty-state border-0">
            <h5 class="fw-semibold text-navy mb-1">No payment records yet</h5>
            <p class="text-slate small mb-0">
              Submitted subscription requests, payment statuses, and confirmed GST invoices appear here automatically.
            </p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table vb-table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th>Invoice #</th>
                  <th>Transaction ID</th>
                  <th>Startup &amp; Plan</th>
                  <th>Date (IST)</th>
                  <th>Base (INR)</th>
                  <th>18% GST</th>
                  <th>Total (INR)</th>
                  <th>Status</th>
                  <th class="text-end">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (p of payments(); track p.transactionId) {
                  <tr>
                    <td class="fw-semibold text-navy font-monospace">
                      {{ hasGeneratedInvoice(p) ? p.invoiceNumber : '—' }}
                    </td>
                    <td>
                      <code class="text-slate" style="font-size: 0.75rem;">{{ p.transactionId }}</code>
                    </td>
                    <td>
                      <div class="fw-semibold text-navy">{{ p.planName }}</div>
                      @if (p.startupName) {
                        <small class="text-gold">{{ p.startupName }}</small>
                      }
                    </td>
                    <td class="text-slate tabular-nums">
                      {{ p.date ? (p.date | istDate:'datetime') : '—' }}
                    </td>
                    <td class="tabular-nums">{{ p.baseAmountInr | inrCurrency }}</td>
                    <td class="tabular-nums">{{ p.gstAmountInr | inrCurrency }}</td>
                    <td class="fw-semibold text-navy tabular-nums">{{ p.amountInr | inrCurrency }}</td>
                    <td>
                      <span class="status-badge"
                        [ngClass]="getDisplayStatusClass(p.status)">
                        {{ getDisplayStatus(p.status) }}
                      </span>
                    </td>
                    <td class="text-end">
                      @if (hasGeneratedInvoice(p)) {
                        <div class="d-inline-flex align-items-center gap-1">
                          <button
                            type="button"
                            class="btn btn-outline-navy btn-sm"
                            (click)="openInvoiceModal(p)">
                            Invoice
                          </button>
                          <button
                            type="button"
                            class="btn btn-pill-subtle btn-sm px-2"
                            title="Print Tax Receipt"
                            aria-label="Print Tax Receipt"
                            (click)="downloadReceipt(p)">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="6 9 6 2 18 2 18 9"/><path d="M6 18H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2h-2"/><rect x="6" y="14" width="12" height="8"/></svg>
                          </button>
                        </div>
                      } @else if (getDisplayStatus(p.status) === 'PENDING') {
                        <span class="text-warning-emphasis small fw-semibold">Awaiting Confirmation</span>
                      } @else if (getDisplayStatus(p.status) === 'REFUNDED') {
                        <span class="text-slate small">Refunded</span>
                      } @else {
                        <span class="text-muted small">Payment Failed</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Formal Tax Invoice Viewer Modal (Rendered Only for Verified Paid Invoices) -->
      @if (selectedInvoice) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4 p-md-5" style="max-width: 680px;" id="printable-invoice">
            <div class="d-flex justify-content-between align-items-start border-bottom pb-4 mb-4">
              <div>
                <h4 class="font-serif fw-bold text-navy mb-0">Venture<span class="text-gold">Bridge</span></h4>
                <div class="text-muted small" style="font-size: 0.72rem;">VentureBridge Technologies India Pvt Ltd</div>
                <div class="text-slate small mt-1">
                  <strong>Platform GSTIN:</strong> <code class="text-navy">29AABCV2026B1Z5</code>
                </div>
              </div>

              <div class="text-end">
                <span class="badge bg-gold-subtle border px-3 py-1 font-monospace mb-1">ORIGINAL TAX INVOICE</span>
                <div class="fw-bold text-navy fs-6 font-monospace">{{ selectedInvoice.invoiceNumber }}</div>
                <div class="text-muted small">Date: {{ selectedInvoice.date | istDate:'date' }}</div>
              </div>
            </div>

            <div class="row g-3 mb-4 small">
              <div class="col-6">
                <span class="text-muted d-block" style="font-size: 0.7rem;">BILLED TO:</span>
                <strong class="text-navy">{{ selectedInvoice.userName || authService.currentUser()?.fullName }}</strong>
                <div class="text-slate">{{ selectedInvoice.userEmail || authService.currentUser()?.email }}</div>
                @if (selectedInvoice.startupName) {
                  <div class="text-slate fw-semibold">{{ selectedInvoice.startupName }}</div>
                }
              </div>
              <div class="col-6 text-end">
                <span class="text-muted d-block" style="font-size: 0.7rem;">TRANSACTION REFERENCE:</span>
                <strong class="font-monospace text-navy">{{ selectedInvoice.transactionId }}</strong>
                @if (selectedInvoice.gstNumber) {
                  <div class="text-muted mt-1" style="font-size: 0.72rem;">GSTIN: {{ selectedInvoice.gstNumber }}</div>
                }
                <div class="text-success fw-semibold mt-1">Payment Verified (PAID)</div>
              </div>
            </div>

            <div class="table-responsive mb-4">
              <table class="table table-bordered small mb-0">
                <thead class="table-light">
                  <tr>
                    <th>Description</th>
                    <th>HSN / SAC</th>
                    <th class="text-end">Base Amount</th>
                    <th class="text-end">18% IGST</th>
                    <th class="text-end">Total Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <div class="fw-bold text-navy">{{ selectedInvoice.planName }} ({{ selectedInvoice.billingCycle || 'MONTHLY' }})</div>
                      @if (selectedInvoice.startupName) {
                        <span class="text-muted" style="font-size: 0.72rem;">Startup: {{ selectedInvoice.startupName }}</span>
                      }
                    </td>
                    <td><code>998314</code></td>
                    <td class="text-end">{{ selectedInvoice.baseAmountInr | inrCurrency }}</td>
                    <td class="text-end">{{ selectedInvoice.gstAmountInr | inrCurrency }}</td>
                    <td class="text-end fw-bold text-navy">{{ selectedInvoice.amountInr | inrCurrency }}</td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div class="d-flex justify-content-end mb-4">
              <div style="min-width: 260px;" class="small">
                <div class="d-flex justify-content-between mb-1">
                  <span class="text-muted">Taxable Subtotal:</span>
                  <span class="fw-semibold text-navy">{{ selectedInvoice.baseAmountInr | inrCurrency }}</span>
                </div>
                <div class="d-flex justify-content-between mb-1">
                  <span class="text-muted">Integrated GST (18%):</span>
                  <span class="fw-semibold text-navy">{{ selectedInvoice.gstAmountInr | inrCurrency }}</span>
                </div>
                <div class="d-flex justify-content-between pt-2 border-top mt-2">
                  <span class="fw-bold text-navy fs-6">Grand Total (INR):</span>
                  <strong class="text-gold fs-5">{{ selectedInvoice.amountInr | inrCurrency }}</strong>
                </div>
              </div>
            </div>

            <div class="d-flex justify-content-end gap-2 pt-3 border-top">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="selectedInvoice = null">Close</button>
              <button type="button" class="btn btn-gold py-2 px-4" (click)="printInvoice()">Print Tax Invoice 🖨️</button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class FounderPaymentsComponent implements OnInit {
  private paymentService = inject(PaymentService);
  private startupService = inject(StartupService);
  authService = inject(AuthService);

  payments = signal<PaymentReceipt[]>([]);
  startups = signal<Startup[]>([]);
  selectedStartupId = signal<number | null>(null);
  isLoading = signal(true);
  selectedInvoice: PaymentReceipt | null = null;
  exportMessage = signal<string | null>(null);

  verifiedInvoicesCount = computed(() => this.payments().filter(p => this.hasGeneratedInvoice(p)).length);
  failedCount = computed(() =>
    this.payments().filter(p => this.getDisplayStatus(p.status) === 'FAILED').length
  );

  getDisplayStatus(status?: string): 'PAID' | 'PENDING' | 'FAILED' | 'REFUNDED' {
    const upper = (status || '').toUpperCase();
    if (upper === 'SUCCESS' || upper === 'PAID') return 'PAID';
    if (upper === 'REFUNDED') return 'REFUNDED';
    if (upper === 'FAILED') return 'FAILED';
    return 'PENDING';
  }

  getDisplayStatusClass(status?: string): string {
    switch (this.getDisplayStatus(status)) {
      case 'PAID': return 'status-accepted';
      case 'PENDING': return 'status-pending';
      case 'REFUNDED': return 'status-rescheduled';
      default: return 'status-rejected';
    }
  }

  ngOnInit(): void {
    this.startupService.getMyStartups().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.startups.set(res.data);
        }
      }
    });
    this.loadPayments();
  }

  onFilterStartup(startupId: number | null): void {
    this.selectedStartupId.set(startupId);
    this.loadPayments();
  }

  loadPayments(): void {
    this.isLoading.set(true);
    this.paymentService.getPaymentHistory(this.selectedStartupId()).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          this.payments.set(res.data);
        }
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
  }

  hasGeneratedInvoice(p: PaymentReceipt): boolean {
    return !!(p.hasInvoice || ((p.status === 'SUCCESS' || p.status === 'PAID') && p.invoiceNumber));
  }

  totalPaid(): number {
    return this.payments()
      .filter(p => p.status === 'SUCCESS' || p.status === 'PAID')
      .reduce((acc, p) => acc + (p.amountInr || 0), 0);
  }

  openInvoiceModal(receipt: PaymentReceipt): void {
    if (!this.hasGeneratedInvoice(receipt)) return;
    this.selectedInvoice = receipt;
  }

  printInvoice(): void {
    window.print();
  }

  downloadReceipt(p: PaymentReceipt): void {
    if (!this.hasGeneratedInvoice(p)) return;
    this.openInvoiceModal(p);
    setTimeout(() => window.print(), 300);
  }

  exportCsvStatement(): void {
    const rows = this.payments();
    if (rows.length === 0) return;
    const header = ['InvoiceNumber', 'TransactionId', 'Startup', 'Plan', 'BillingCycle', 'Date', 'BaseINR', 'GSTINR', 'TotalINR', 'Status'];
    const lines = rows.map(p => [
      p.invoiceNumber || '',
      p.transactionId,
      (p.startupName || '').replace(/,/g, ' '),
      (p.planName || '').replace(/,/g, ' '),
      p.billingCycle || '',
      p.date || '',
      String(p.baseAmountInr || 0),
      String(p.gstAmountInr || 0),
      String(p.amountInr || 0),
      p.status
    ].join(','));
    const csv = [header.join(','), ...lines].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'VentureBridge_Payment_Statement.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    this.exportMessage.set('Exported actual transaction statement as CSV.');
  }
}
