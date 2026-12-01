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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <span class="badge-gold-subtle mb-2 d-inline-block">Financial Audit Ledger</span>
          <h3 class="font-serif fw-bold text-navy mb-1">Razorpay Payments & Tax Invoice Ledger</h3>
          <p class="text-slate small mb-0">Live platform transaction audit, GST itemization, and verified payment signatures</p>
        </div>
        <div class="mt-3 mt-md-0">
          <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2 small">
            ✓ Razorpay Gateway Connected
          </span>
        </div>
      </div>

      <!-- Macro Payment Stats in INR -->
      <div class="row g-4 mb-4">
        <div class="col-md-4">
          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white">
            <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem;">TOTAL VERIFIED REVENUE</small>
            <div class="fs-3 fw-bold text-navy mt-1">{{ totalGross() | inrCurrency }}</div>
            <small class="text-success small mt-1 d-block">{{ successfulCount() }} Settled Transactions</small>
          </div>
        </div>

        <div class="col-md-4">
          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white">
            <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem;">GST COLLECTED (18% IGST)</small>
            <div class="fs-3 fw-bold text-gold mt-1">{{ totalGst() | inrCurrency }}</div>
            <small class="text-slate small mt-1 d-block">GSTR-1 Reconciliation Ready</small>
          </div>
        </div>

        <div class="col-md-4">
          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white">
            <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem;">SUCCESS / CONVERSION RATE</small>
            <div class="fs-3 fw-bold text-success mt-1">{{ successRate() }}%</div>
            <small class="text-slate small mt-1 d-block">{{ payments().length }} Total Gateway Orders</small>
          </div>
        </div>
      </div>

      <!-- Payments Table -->
      <div class="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
        <div class="p-3 border-bottom d-flex justify-content-between align-items-center">
          <h6 class="fw-bold text-navy mb-0">Razorpay Transaction Stream</h6>
          <span class="text-slate small">All amounts recorded in Indian Rupees (INR)</span>
        </div>

        @if (isLoading()) {
          <div class="text-center py-5">
            <div class="spinner-border text-gold" role="status"></div>
          </div>
        } @else if (payments().length === 0) {
          <div class="text-center py-5 text-muted">
            <p class="mb-0">No Razorpay payment records found yet.</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="bg-light">
                <tr class="small text-navy">
                  <th class="ps-4">REFERENCE / ORDER ID</th>
                  <th>SUBSCRIBER</th>
                  <th>PLAN TIER</th>
                  <th>AMOUNT (INR)</th>
                  <th>18% GST</th>
                  <th>DATE (IST)</th>
                  <th class="pe-4">STATUS</th>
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
