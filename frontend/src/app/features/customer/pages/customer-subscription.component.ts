import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { PaymentService } from '../../../core/services/payment.service';
import { SubscriptionPlan } from '../../../core/models/payment.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-customer-subscription',
  standalone: true,
  imports: [CommonModule, RouterModule, InrCurrencyPipe, StatusBadgeComponent],
  template: `
    <div class="customer-subscription-page">
      <!-- Header -->
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill px-3 py-1 small fw-bold mb-2 d-inline-block">
            Buyer Privileges
          </span>
          <h3 class="font-serif fw-bold text-navy mb-1">Customer Membership & Plans</h3>
          <p class="text-slate small mb-0">
            Enterprise discovery access, RFPs, demo bookings, and platform tier reference
          </p>
        </div>
      </div>

      <!-- Active Customer Complimentary Tier Card -->
      <div class="card border-0 shadow-sm rounded-4 p-4 bg-white mb-4 position-relative overflow-hidden"
           style="border-left: 5px solid #F59E0B !important;">
        <div class="row g-4 align-items-center">
          <div class="col-lg-8">
            <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span class="badge bg-warning text-dark rounded-pill px-3 py-1 fw-bold" style="font-size: 0.72rem; letter-spacing: 0.05em;">
                ✓ ACTIVE TIER
              </span>
              <app-status-badge status="ACTIVE" label="Free Lifetime Access"></app-status-badge>
              <span class="badge bg-light text-navy border rounded-pill px-2 py-1" style="font-size: 0.7rem;">
                ZERO BUYER FEES
              </span>
            </div>

            <h3 class="font-serif fw-bold text-navy mb-1">Enterprise & Retail Customer Access</h3>
            <p class="text-slate small mb-3">
              As a prospective corporate client, procurement manager, or individual customer on VentureBridge, your account includes
              complete free access to discover cutting-edge Indian tech products, request quotes, and book live demos with founders.
            </p>

            <div class="row g-2 small">
              <div class="col-sm-4">
                <div class="p-2 px-3 rounded-3 bg-light">
                  <span class="text-muted d-block" style="font-size: 0.7rem;">CUSTOMER PRICING</span>
                  <strong class="text-success">₹0 / Free Always</strong>
                </div>
              </div>
              <div class="col-sm-4">
                <div class="p-2 px-3 rounded-3 bg-light">
                  <span class="text-muted d-block" style="font-size: 0.7rem;">PRODUCT DISCOVERY</span>
                  <strong class="text-navy">Unlimited Browsing</strong>
                </div>
              </div>
              <div class="col-sm-4">
                <div class="p-2 px-3 rounded-3 bg-light">
                  <span class="text-muted d-block" style="font-size: 0.7rem;">DEMO REQUESTS</span>
                  <strong class="text-navy">Direct to Founders</strong>
                </div>
              </div>
            </div>
          </div>

          <div class="col-lg-4 border-lg-start ps-lg-4">
            <div class="p-3 rounded-4" style="background-color: var(--color-bg-secondary);">
              <div class="fw-bold text-navy small mb-2">Included Buyer Privileges:</div>
              <ul class="list-unstyled small mb-0 d-flex flex-column gap-2 text-navy">
                <li class="d-flex align-items-center gap-2">
                  <span class="text-warning-emphasis fw-bold">✓</span> Direct product demo scheduling
                </li>
                <li class="d-flex align-items-center gap-2">
                  <span class="text-warning-emphasis fw-bold">✓</span> Enterprise RFP submission
                </li>
                <li class="d-flex align-items-center gap-2">
                  <span class="text-warning-emphasis fw-bold">✓</span> Real-time chat with product founders
                </li>
                <li class="d-flex align-items-center gap-2">
                  <span class="text-warning-emphasis fw-bold">✓</span> Zero transaction surcharges on quotes
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <!-- Platform Startup Founder Tiers (Reference Pricing) -->
      <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
        <div>
          <h5 class="fw-bold text-navy mb-0">Platform Founder Tiers (Reference Pricing in INR)</h5>
          <span class="text-slate small">Startup founder subscriptions powering the VentureBridge product ecosystem</span>
        </div>
        <span class="badge bg-light text-navy border px-3 py-2 rounded-pill small">
          Prices in INR (₹) + 18% GST
        </span>
      </div>

      @if (isLoading()) {
        <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white mb-4">
          <div class="spinner-border text-gold mx-auto" role="status"></div>
          <p class="text-slate small mt-3 mb-0">Loading live platform membership tiers...</p>
        </div>
      } @else {
        <div class="row g-4 mb-4">
          @for (plan of plans(); track plan.id) {
            <div class="col-md-4">
              <div class="card h-100 rounded-4 shadow-sm p-4 bg-white d-flex flex-column justify-content-between border-top border-4"
                   [style.border-top-color]="plan.code === 'PREMIUM' ? 'var(--color-navy)' : plan.code === 'GROWTH' ? 'var(--color-gold)' : '#10B981'">
                <div>
                  <div class="d-flex justify-content-between align-items-center mb-2">
                    <span class="badge rounded-pill px-3 py-1 text-uppercase fw-bold bg-light text-navy border" style="font-size: 0.7rem;">
                      {{ plan.code }}
                    </span>
                    @if (plan.code === 'GROWTH') {
                      <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill small">
                        Most Popular
                      </span>
                    }
                  </div>

                  <h5 class="font-serif fw-bold text-navy mb-1">{{ plan.name }}</h5>
                  <p class="text-slate small mb-3">{{ plan.description }}</p>

                  <div class="p-3 rounded-3 mb-3" style="background-color: var(--color-bg-secondary);">
                    <div class="d-flex align-items-baseline gap-1">
                      <span class="fs-3 fw-bold text-navy">{{ (plan.priceMonthly ?? plan.priceInr) | inrCurrency }}</span>
                      <span class="text-muted small"> / month</span>
                    </div>
                    <div class="text-muted small" style="font-size: 0.74rem;">
                      Annual: {{ (plan.priceAnnual ?? plan.priceInr * 10) | inrCurrency }} / year
                    </div>
                  </div>

                  <ul class="list-unstyled small d-flex flex-column gap-2 mb-4 text-slate">
                    @for (feat of plan.features; track feat) {
                      <li class="d-flex align-items-start gap-2">
                        <span class="text-success fw-bold">✓</span>
                        <span>{{ feat }}</span>
                      </li>
                    }
                  </ul>
                </div>

                <div class="mt-auto pt-3 border-top text-center">
                  <span class="badge bg-light text-slate border rounded-pill px-3 py-1 small">
                    For Indian Startup Founders
                  </span>
                </div>
              </div>
            </div>
          } @empty {
            <div class="col-12">
              <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white">
                <div class="fs-1 text-gold mb-2">📋</div>
                <h5 class="fw-bold text-navy">No Subscription Plans Available</h5>
                <p class="text-slate small mb-0">Platform subscription plans are currently being configured.</p>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class CustomerSubscriptionComponent implements OnInit {
  private paymentService = inject(PaymentService);

  plans = signal<SubscriptionPlan[]>([]);
  isLoading = signal(true);

  ngOnInit(): void {
    this.loadPlans();
  }

  loadPlans(): void {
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
}
