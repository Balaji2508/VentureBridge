import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AdminService } from '../../../core/services/admin.service';
import { PaymentReceipt } from '../../../core/models/payment.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-admin-payments',
  standalone: true,
  imports: [CommonModule, InrCurrencyPipe, IstDatePipe, StatusBadgeComponent],
  template: `
    <div class="admin-payments-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Financial Audit Ledger</span>
          <h1 class="vb-page-title">Razorpay Payments &amp; Tax Invoice Ledger</h1>
          <p class="vb-page-subtitle">Live platform transaction audit, GST itemization, and verified payment signatures</p>
        </div>
        <div>
          <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2 small d-inline-flex align-items-center gap-1">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
            Razorpay Gateway Connected
          </span>
        </div>
      </div>

      <!-- Macro Payment Stats in INR -->
      <div class="row g-4 mb-4">
        <div class="col-md-4">
          <div class="vb-surface p-4">
            <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem; letter-spacing: 0.04em;">Total Verified Revenue</small>
            <div class="fs-3 fw-bold text-navy font-mono mt-1">{{ totalGross() | inrCurrency }}</div>
            <small class="text-success small mt-1 d-block">{{ successfulCount() }} Settled Transactions</small>
          </div>
        </div>

        <div class="col-md-4">
          <div class="vb-surface p-4">
            <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem; letter-spacing: 0.04em;">GST Collected (18% IGST)</small>
            <div class="fs-3 fw-bold text-gold font-mono mt-1">{{ totalGst() | inrCurrency }}</div>
            <small class="text-slate small mt-1 d-block">GSTR-1 Reconciliation Ready</small>
          </div>
        </div>

        <div class="col-md-4">
          <div class="vb-surface p-4">
            <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem; letter-spacing: 0.04em;">Success / Conversion Rate</small>
            <div class="fs-3 fw-bold text-success font-mono mt-1">{{ successRate() }}%</div>
            <small class="text-slate small mt-1 d-block">{{ payments().length }} Total Gateway Orders</small>
          </div>
        </div>
      </div>

      <!-- Payments Table -->
      <div class="vb-surface overflow-hidden">
        <div class="p-3 border-bottom d-flex justify-content-between align-items-center">
          <h6 class="fw-semibold text-navy mb-0">Razorpay Transaction Stream</h6>
          <span class="text-slate small">All amounts recorded in Indian Rupees (INR)</span>
        </div>

        @if (isLoading()) {
          <div class="p-4">
            @for (i of [1,2,3]; track i) {
              <div class="vb-skeleton mb-2" style="height: 52px;"></div>
            }
          </div>
        } @else if (payments().length === 0) {
          <div class="vb-empty-state">
            <p class="text-slate mb-0">No Razorpay payment records found yet.</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table vb-table table-hover align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-4">Reference / Order ID</th>
                  <th>Subscriber</th>
                  <th>Plan Tier</th>
                  <th>Amount (INR)</th>
                  <th>18% GST</th>
                  <th>Date (IST)</th>
                  <th class="pe-4">Status</th>
                </tr>
              </thead>
              <tbody>
                @for (p of payments(); track p.transactionId) {
                  <tr>
                    <td class="ps-4">
                      <div class="font-monospace fw-bold text-navy small">{{ p.invoiceNumber || p.transactionId }}</div>
                      <small class="text-muted font-monospace" style="font-size: 0.7rem;">{{ p.razorpayOrderId || p.transactionId }}</small>
                    </td>
                    <td>
                      <div class="fw-bold text-navy small">{{ p.userName || p.customerName || 'Founder' }}</div>
                      <small class="text-slate">{{ p.userEmail || p.customerEmail }}</small>
                    </td>
                    <td>
                      <span class="badge bg-light text-navy border small">{{ p.planName }}</span>
                    </td>
                    <td class="text-gold small fw-bold">
                      {{ p.amountInr | inrCurrency }}
                    </td>
                    <td class="text-slate small font-monospace">
                      {{ p.gstAmountInr | inrCurrency }}
                    </td>
                    <td class="text-slate small">
                      {{ p.date | istDate:'datetime' }}
                    </td>
                    <td class="pe-4">
                      <app-status-badge [status]="p.status"></app-status-badge>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `
})
export class AdminPaymentsComponent implements OnInit {
  private adminService = inject(AdminService);

  payments = signal<PaymentReceipt[]>([]);
  isLoading = signal(true);

  totalGross = computed(() =>
    this.payments()
      .filter(p => p.status === 'SUCCESS' || p.status === 'PAID')
      .reduce((acc, p) => acc + (p.amountInr || 0), 0)
  );

  totalGst = computed(() =>
    this.payments()
      .filter(p => p.status === 'SUCCESS' || p.status === 'PAID')
      .reduce((acc, p) => acc + (p.gstAmountInr || 0), 0)
  );

  successfulCount = computed(() =>
    this.payments().filter(p => p.status === 'SUCCESS' || p.status === 'PAID').length
  );

  successRate = computed(() => {
    const total = this.payments().length;
    if (total === 0) return 100;
    return Math.round((this.successfulCount() / total) * 100);
  });

  ngOnInit(): void {
    this.adminService.getRecentPayments(50).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          this.payments.set(res.data);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }
}
