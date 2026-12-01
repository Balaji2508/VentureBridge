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
    <div class="pricing-page py-5 bg-subtle min-vh-100" style="background-color: var(--color-bg-subtle);">
      <div class="container-xl">

        <div class="text-center mb-5 pb-3">
          <span class="badge-gold-subtle mb-2">Transparent INR Pricing</span>
          <h1 class="display-5 font-serif fw-bold text-navy mb-2">Founder Subscription Plans</h1>
          <p class="text-slate fs-6" style="max-width: 600px; margin: 0 auto;">
            Empowering Indian startups with verified investor discovery, deal rooms, and enterprise customer reach.
          </p>
          <div class="mt-3">
            <span class="badge bg-white text-navy border px-3 py-1 rounded-pill small">
              🇮🇳 All prices in Indian Rupees (₹) • 18% Statutory GST included at checkout
            </span>
          </div>
        </div>

        @if (isLoading()) {
          <div class="text-center py-5">
            <div class="spinner-border text-gold" role="status"></div>
          </div>
        } @else {
          <div class="row g-4 justify-content-center">
            @for (plan of plans(); track plan.id) {
              <div class="col-lg-4 col-md-6">
                <div
                  class="card h-100 rounded-5 p-4 p-lg-5 border-0 shadow-sm card-hover bg-white position-relative d-flex flex-column justify-content-between"
                  [class.featured-plan]="plan.code === 'GROWTH'">

                  @if (plan.code === 'GROWTH') {
                    <div class="position-absolute top-0 start-50 translate-middle">
                      <span class="badge btn-gold rounded-pill px-3 py-1 shadow-sm text-uppercase" style="font-size: 0.75rem; letter-spacing: 0.08em;">
                        Most Popular
                      </span>
                    </div>
                  }

                  <div>
                    <h3 class="fw-bold text-navy mb-1">{{ plan.name }}</h3>
                    <p class="text-slate small mb-4">{{ plan.description }}</p>

                    <div class="mb-4">
                      <div class="d-flex align-items-baseline gap-1">
                        <span class="display-5 font-serif fw-bold text-navy">{{ plan.priceInr | inrCurrency }}</span>
                        <span class="text-muted small">/ {{ (plan.billingCycle || 'MONTHLY').toLowerCase() }}</span>
                      </div>
                      <div class="text-slate" style="font-size: 0.75rem;">+ 18% GST (₹{{ (plan.priceInr * 0.18).toFixed(2) }})</div>
                    </div>

                    <div class="features-list mb-4">
                      <div class="fw-semibold text-navy small mb-2 text-uppercase" style="letter-spacing: 0.05em; font-size: 0.72rem;">Included Features:</div>
                      <ul class="list-unstyled d-flex flex-column gap-2 mb-0" style="font-size: 0.9rem;">
                        <li class="d-flex align-items-center gap-2 text-slate">
                          <span class="text-success fw-bold">✓</span> Up to {{ plan.maxStartups }} Startup Profiles
                        </li>
                        <li class="d-flex align-items-center gap-2 text-slate">
                          <span class="text-success fw-bold">✓</span> Up to {{ plan.maxProductsPerStartup }} Products per Startup
                        </li>
                        <li class="d-flex align-items-center gap-2 text-slate">
                          <span class="text-success fw-bold">✓</span> MCA & DPIIT Verification Badge
                        </li>
                        @if (plan.directInvestorMessaging) {
                          <li class="d-flex align-items-center gap-2 text-slate">
                            <span class="text-success fw-bold">✓</span> Direct Investor Pitch Meetings
                          </li>
                        }
                        @if (plan.featuredListing) {
                          <li class="d-flex align-items-center gap-2 text-slate">
                            <span class="text-success fw-bold">✓</span> Homepage Featured Placement
                          </li>
                        }
                      </ul>
                    </div>
                  </div>

                  <!-- Checkout Action -->
                  <div>
                    <button
                      class="btn w-100 py-3 rounded-pill fw-semibold shadow-sm"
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
              <div class="d-flex align-items-center gap-2">
                <span class="fs-4">🧾</span>
                <h5 class="fw-bold text-navy mb-0">Tax Invoice & Payment Receipt</h5>
              </div>
              <button class="btn-close" (click)="paymentReceipt = null"></button>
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
