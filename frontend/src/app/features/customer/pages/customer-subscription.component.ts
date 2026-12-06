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
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Buyer Privileges</span>
          <h1 class="vb-page-title">Customer Membership &amp; Plans</h1>
          <p class="vb-page-subtitle">Enterprise discovery access, RFPs, demo bookings, and platform tier reference</p>
        </div>
      </div>

      <!-- Active Customer Complimentary Tier Card -->
      <div class="vb-surface p-4 mb-4 position-relative overflow-hidden border-start border-4 border-warning">
        <div class="row g-4 align-items-center">
          <div class="col-lg-8">
            <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span class="badge bg-warning text-dark rounded-pill px-3 py-1 fw-semibold d-inline-flex align-items-center gap-1" style="font-size: 0.7rem; letter-spacing: 0.04em;">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                ACTIVE TIER
              </span>
              <app-status-badge status="ACTIVE" label="Free Lifetime Access"></app-status-badge>
              <span class="badge bg-subtle text-navy border rounded-pill px-2 py-1" style="font-size: 0.7rem;">
                ZERO BUYER FEES
              </span>
            </div>

            <h3 class="font-serif fw-bold text-navy mb-1">Enterprise &amp; Retail Customer Access</h3>
            <p class="text-slate small mb-3">
              As a prospective corporate client, procurement manager, or individual customer on VentureBridge, your account includes
              free access to discover Indian tech products, request quotes, and book live demos with founders.
            </p>

            <div class="row g-2 small">
              <div class="col-sm-4">
                <div class="p-2 px-3 rounded-3 vb-subtle-card">
                  <span class="text-muted d-block" style="font-size: 0.7rem;">CUSTOMER PRICING</span>
                  <strong class="text-success font-mono">₹0 / Free Always</strong>
                </div>
              </div>
              <div class="col-sm-4">
                <div class="p-2 px-3 rounded-3 vb-subtle-card">
                  <span class="text-muted d-block" style="font-size: 0.7rem;">PRODUCT DISCOVERY</span>
                  <strong class="text-navy">Unlimited Browsing</strong>
                </div>
              </div>
              <div class="col-sm-4">
                <div class="p-2 px-3 rounded-3 vb-subtle-card">
                  <span class="text-muted d-block" style="font-size: 0.7rem;">DEMO REQUESTS</span>
                  <strong class="text-navy">Direct to Founders</strong>
                </div>
              </div>
            </div>
          </div>

          <div class="col-lg-4 border-lg-start ps-lg-4">
            <div class="p-3 rounded-3 vb-subtle-card">
              <div class="fw-semibold text-navy small mb-2">Included Buyer Privileges</div>
              <ul class="list-unstyled small mb-0 d-flex flex-column gap-2 text-navy">
                <li class="d-flex align-items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="text-warning-emphasis flex-shrink-0"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  Direct product demo scheduling
                </li>
                <li class="d-flex align-items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="text-warning-emphasis flex-shrink-0"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  Enterprise RFP submission
                </li>
                <li class="d-flex align-items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="text-warning-emphasis flex-shrink-0"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  Structured startup &amp; product discovery
                </li>
                <li class="d-flex align-items-center gap-2">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="text-warning-emphasis flex-shrink-0"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  Zero transaction surcharges on quotes
                </li>
              </ul>
            </div>
          </div>
        </div>
      </div>

      <!-- Platform Startup Founder Tiers (Reference Pricing) -->
      <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
        <div>
          <h5 class="fw-semibold text-navy mb-0">Platform Founder Tiers (Reference Pricing in INR)</h5>
          <span class="text-slate small">Startup founder subscriptions powering the VentureBridge product ecosystem</span>
        </div>
        <span class="badge bg-subtle text-navy border px-3 py-2 rounded-pill small">
          Prices in INR (₹) + 18% GST
        </span>
      </div>

      @if (isLoading()) {
        <div class="vb-surface p-4 mb-4">
          <div class="row g-3">
            @for (i of [1,2,3]; track i) {
              <div class="col-md-4"><div class="vb-skeleton" style="height: 220px;"></div></div>
            }
          </div>
        </div>
      } @else {
        <div class="row g-4 mb-4">
          @for (plan of plans(); track plan.id) {
            <div class="col-md-4">
              <div class="vb-surface h-100 p-4 d-flex flex-column justify-content-between border-top border-4"
                   [style.border-top-color]="plan.code === 'PREMIUM' ? 'var(--vb-ink)' : plan.code === 'GROWTH' ? 'var(--vb-accent)' : 'var(--vb-emerald)'">
                <div>
                  <div class="d-flex justify-content-between align-items-center mb-2">
                    <span class="badge rounded-pill px-3 py-1 text-uppercase fw-semibold bg-subtle text-navy border" style="font-size: 0.7rem;">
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

                  <div class="p-3 rounded-3 mb-3 vb-subtle-card">
                    <div class="d-flex align-items-baseline gap-1">
                      <span class="fs-3 fw-bold text-navy font-mono">{{ (plan.priceMonthly ?? plan.priceInr) | inrCurrency }}</span>
                      <span class="text-muted small"> / month</span>
                    </div>
                    <div class="text-muted small font-mono" style="font-size: 0.74rem;">
                      Annual: {{ (plan.priceAnnual ?? plan.priceInr * 10) | inrCurrency }} / year
                    </div>
                  </div>

                  <ul class="list-unstyled small d-flex flex-column gap-2 mb-4 text-slate">
                    @for (feat of plan.features; track feat) {
                      <li class="d-flex align-items-start gap-2">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="text-success flex-shrink-0 mt-1"><polyline points="20 6 9 17 4 12"></polyline></svg>
                        <span>{{ feat }}</span>
                      </li>
                    }
                  </ul>
                </div>

                <div class="mt-auto pt-3 border-top text-center">
                  <span class="badge bg-subtle text-slate border rounded-pill px-3 py-1 small">
                    For Indian Startup Founders
                  </span>
                </div>
              </div>
            </div>
          } @empty {
            <div class="col-12">
              <div class="vb-surface vb-empty-state">
                <div class="vb-empty-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                </div>
                <h5 class="fw-semibold text-navy mb-1">No Subscription Plans Available</h5>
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
