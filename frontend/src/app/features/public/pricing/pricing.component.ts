import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { PaymentService } from '../../../core/services/payment.service';
import { AuthService } from '../../../core/services/auth.service';
import { SubscriptionPlan, PaymentReceipt } from '../../../core/models/payment.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-pricing',
  standalone: true,
  imports: [CommonModule, RouterModule, InrCurrencyPipe],
  template: `
    <div class="pricing-page py-5 min-vh-100">
      <div class="container-xl">

        <div class="text-center mb-5 pb-2">
          <span class="badge-gold-subtle mb-2">Transparent INR Pricing</span>
          <h1 class="fw-bold text-navy mb-2" style="font-size: clamp(1.8rem, 3vw, 2.5rem); letter-spacing: -0.025em;">Founder Subscription Plans</h1>
          <p class="text-slate small mx-auto mb-3" style="max-width: 560px;">
            Unlock verified investor discovery, confidential deal rooms, and enterprise product showcases. All plans billed in INR with 18% GST invoicing.
          </p>
        </div>

        @if (isLoading()) {
          <div class="row g-4 justify-content-center">
            @for (n of [1, 2, 3]; track n) {
              <div class="col-lg-4 col-md-6">
                <div class="vb-surface p-4" style="height: 360px;">
                  <div class="vb-skeleton mb-3" style="width: 50%; height: 24px;"></div>
                  <div class="vb-skeleton mb-4" style="width: 70%; height: 36px;"></div>
                  <div class="vb-skeleton" style="width: 100%; height: 180px;"></div>
                </div>
              </div>
            }
          </div>
        } @else {
          <div class="row g-4 justify-content-center">
            @for (plan of plans(); track plan.id) {
              <div class="col-lg-4 col-md-6">
                <div
                  class="vb-surface vb-dash-card-hover h-100 p-4 p-lg-4 position-relative d-flex flex-column justify-content-between"
                  [class.featured-plan]="plan.code === 'GROWTH'">

                  <div>
                    <div class="d-flex justify-content-between align-items-center mb-2">
                      <h4 class="fw-bold text-navy mb-0">{{ plan.name }}</h4>
                      @if (plan.code === 'GROWTH') {
                        <span class="badge-gold-subtle">Recommended</span>
                      }
                    </div>
                    <p class="text-slate small mb-4">{{ plan.description }}</p>

                    <div class="mb-4 pb-3 border-bottom">
                      <div class="d-flex align-items-baseline gap-1">
                        <span class="fw-bold text-navy tabular-nums" style="font-size: 2rem; letter-spacing: -0.03em;">{{ plan.priceInr | inrCurrency }}</span>
                        <span class="text-muted small">/ {{ (plan.billingCycle || 'MONTHLY').toLowerCase() }}</span>
                      </div>
                      <div class="text-muted tabular-nums" style="font-size: 0.75rem;">+ 18% GST (&#8377;{{ (plan.priceInr * 0.18).toFixed(2) }})</div>
                    </div>

                    <div class="mb-4">
                      <div class="fw-semibold text-muted small mb-2 text-uppercase" style="letter-spacing: 0.06em; font-size: 0.7rem;">Included Capabilities</div>
                      <ul class="list-unstyled d-flex flex-column gap-2 mb-0 small">
                        <li class="d-flex align-items-center gap-2 text-slate">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--vb-success)" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                          <span>Up to {{ plan.maxStartups }} Startup Profiles</span>
                        </li>
                        <li class="d-flex align-items-center gap-2 text-slate">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--vb-success)" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                          <span>Up to {{ plan.maxProductsPerStartup }} Products per Startup</span>
                        </li>
                        <li class="d-flex align-items-center gap-2 text-slate">
                          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--vb-success)" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                          <span>MCA &amp; DPIIT Verification Badge</span>
                        </li>
                        @if (plan.directInvestorMessaging) {
                          <li class="d-flex align-items-center gap-2 text-slate">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--vb-success)" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                            <span>Direct Investor Pitch Meetings</span>
                          </li>
                        }
                        @if (plan.featuredListing) {
                          <li class="d-flex align-items-center gap-2 text-slate">
                            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="var(--vb-success)" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
                            <span>Homepage Featured Placement</span>
                          </li>
                        }
                      </ul>
                    </div>
                  </div>

                  <div>
                    <button
                      type="button"
                      class="btn w-100"
                      [class.btn-gold]="plan.code === 'GROWTH'"
                      [class.btn-outline-navy]="plan.code !== 'GROWTH'"
                      (click)="onSelectPlan(plan)">
                      {{ plan.priceInr === 0 ? 'Get Started Free' : 'Upgrade via Razorpay' }}
                    </button>
                  </div>

                </div>
              </div>
            }
          </div>
        }

      </div>

      <!-- Verified Receipt Modal -->
      @if (paymentReceipt) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-navy mb-0">Tax Invoice &amp; Payment Receipt</h5>
              <button type="button" class="btn-close" (click)="paymentReceipt = null"></button>
            </div>

            <div class="bg-light p-3 rounded-3 mb-3 small">
              <div class="d-flex justify-content-between mb-1">
                <span class="text-muted">Invoice No:</span>
                <strong>{{ paymentReceipt.invoiceNumber }}</strong>
              </div>
              <div class="d-flex justify-content-between mb-1">
                <span class="text-muted">Transaction ID:</span>
                <code>{{ paymentReceipt.transactionId }}</code>
              </div>
              <div class="d-flex justify-content-between mb-1">
                <span class="text-muted">Plan:</span>
                <strong>{{ paymentReceipt.planName }}</strong>
              </div>
              <div class="d-flex justify-content-between mb-1">
                <span class="text-muted">GSTIN:</span>
                <span>{{ paymentReceipt.gstNumber }}</span>
              </div>
              <div class="d-flex justify-content-between pt-2 border-top mt-2">
                <span class="fw-bold">Total Paid (INR):</span>
                <strong class="text-navy fs-6">{{ paymentReceipt.amountInr | inrCurrency }}</strong>
              </div>
            </div>

            <div class="d-flex justify-content-end gap-2">
              <button class="btn btn-pill-subtle" (click)="paymentReceipt = null">Close</button>
              <button class="btn btn-gold" (click)="printInvoice()">Print Receipt</button>
            </div>
          </div>
        </div>
      }

    </div>
  `,
  styles: [`
    .featured-plan {
      border: 2px solid var(--color-gold) !important;
      box-shadow: 0 12px 30px rgba(197, 138, 40, 0.15) !important;
    }
  `]
})
export class PricingComponent implements OnInit {
  private paymentService = inject(PaymentService);
  private authService = inject(AuthService);
  private router = inject(Router);

  plans = signal<SubscriptionPlan[]>([]);
  isLoading = signal(true);
  paymentReceipt: PaymentReceipt | null = null;

  ngOnInit(): void {
    this.isLoading.set(true);
    this.paymentService.getPlans().subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          this.plans.set(res.data);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  onSelectPlan(plan: SubscriptionPlan): void {
    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/login']);
      return;
    }

    if (plan.priceInr === 0) {
      this.router.navigate(['/founder/dashboard']);
      return;
    }

    this.paymentService.createOrder(plan.id).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.paymentService.openCheckout(res.data, (verifyReq) => {
            this.paymentService.verifyPayment(verifyReq).subscribe({
              next: (vRes) => {
                if (vRes.success && vRes.data) {
                  this.paymentReceipt = vRes.data;
                }
              },
              error: (err) => alert('Payment verification failed: ' + (err.error?.message || 'Unknown error'))
            });
          });
        }
      },
      error: (err) => alert('Failed to create payment order: ' + (err.error?.message || 'Unknown error'))
    });
  }

  printInvoice(): void {
    window.print();
  }
}
