import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { forkJoin } from 'rxjs';
import { PaymentService } from '../../../core/services/payment.service';
import { AdminService } from '../../../core/services/admin.service';
import { SubscriptionPlan, SubscriptionRecord } from '../../../core/models/payment.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-admin-subscriptions',
  standalone: true,
  imports: [CommonModule, FormsModule, InrCurrencyPipe, StatusBadgeComponent],
  template: `
    <div class="admin-subscriptions-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Billing Governance</span>
          <h1 class="vb-page-title">Subscription Plans &amp; Tier Pricing</h1>
          <p class="vb-page-subtitle">Manage live founder membership tiers in INR (₹) synced with Razorpay checkout</p>
        </div>
        <div>
          <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2 small font-mono d-inline-flex align-items-center gap-1">
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
            Active Subscriptions: {{ subscriptions().length }}
          </span>
        </div>
      </div>

      @if (saveBanner()) {
        <div class="alert alert-success border-0 rounded-3 py-2 px-3 small mb-4">
          {{ saveBanner() }}
        </div>
      }

      @if (isLoading()) {
        <div class="row g-4 mb-4">
          @for (i of [1,2,3]; track i) {
            <div class="col-lg-4"><div class="vb-skeleton" style="height: 240px;"></div></div>
          }
        </div>
      } @else {
        <div class="row g-4 mb-4">
          @for (plan of plans(); track plan.id) {
            <div class="col-lg-4">
              <div class="vb-surface p-4 h-100 d-flex flex-column border-top border-4"
                [style.border-top-color]="plan.code === 'PREMIUM' ? 'var(--vb-ink)' : plan.code === 'GROWTH' ? 'var(--vb-accent)' : 'var(--vb-emerald)'">
                <div class="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <h5 class="font-serif fw-bold text-navy mb-1">{{ plan.name }}</h5>
                    <app-status-badge [status]="plan.isActive !== false ? 'ACTIVE' : 'INACTIVE'"></app-status-badge>
                  </div>
                  <span class="badge bg-subtle text-navy border small font-mono">
                    {{ countSubscribersForPlan(plan.id) }} Founders
                  </span>
                </div>

                <div class="mb-3">
                  <div class="fs-3 fw-bold text-navy font-mono">
                    {{ (plan.priceMonthly ?? plan.priceInr) | inrCurrency }} <small class="text-muted fs-6 fw-normal">/month</small>
                  </div>
                  <small class="text-slate font-mono">Annual: {{ (plan.priceAnnual ?? plan.priceInr * 10) | inrCurrency }}</small>
                </div>

                <ul class="list-unstyled text-slate small mb-4 flex-grow-1">
                  @for (f of plan.features; track f) {
                    <li class="mb-2 d-flex align-items-start gap-2">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="text-success flex-shrink-0 mt-1"><polyline points="20 6 9 17 4 12"></polyline></svg>
                      <span>{{ f }}</span>
                    </li>
                  }
                </ul>

                <div class="d-flex gap-2 mt-auto pt-3 border-top">
                  <button type="button" class="btn btn-outline-navy btn-sm w-100" (click)="editPlan(plan)">
                    Edit Pricing &amp; Limits
                  </button>
                </div>
              </div>
            </div>
          } @empty {
            <div class="col-12">
              <div class="vb-surface vb-empty-state">
                <div class="vb-empty-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                </div>
                <h5 class="fw-semibold text-navy mb-1">No Subscription Plans Found</h5>
                <p class="text-slate small mb-0">No active plans are currently in the database.</p>
              </div>
            </div>
          }
        </div>
      }

      <!-- Plan Edit Modal -->
      @if (activePlanToEdit) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 480px;">
            <div class="d-flex justify-content-between align-items-center border-bottom pb-3 mb-3">
              <h5 class="font-serif fw-bold text-navy mb-0">Edit Tier: {{ activePlanToEdit.name }}</h5>
              <button type="button" class="btn-close" (click)="activePlanToEdit = null"></button>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Monthly Price (INR ₹)</label>
              <input type="number" class="form-control rounded-3" [(ngModel)]="editMonthly" />
            </div>
            <div class="mb-4">
              <label class="form-label small fw-semibold text-navy">Annual Price (INR ₹)</label>
              <input type="number" class="form-control rounded-3" [(ngModel)]="editAnnual" />
            </div>
            <div class="d-flex justify-content-end gap-2 border-top pt-3">
              <button type="button" class="btn btn-pill-subtle rounded-pill px-4" (click)="activePlanToEdit = null">Cancel</button>
              <button type="button" class="btn btn-gold rounded-pill px-4" (click)="savePlan()">Save Pricing</button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminSubscriptionsComponent implements OnInit {
  private paymentService = inject(PaymentService);
  private adminService = inject(AdminService);

  plans = signal<SubscriptionPlan[]>([]);
  subscriptions = signal<SubscriptionRecord[]>([]);
  isLoading = signal(true);
  saveBanner = signal<string | null>(null);

  activePlanToEdit: SubscriptionPlan | null = null;
  editMonthly = 0;
  editAnnual = 0;

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    forkJoin({
      plansRes: this.paymentService.getPlans(),
      subsRes: this.adminService.getAllSubscriptions()
    }).subscribe({
      next: ({ plansRes, subsRes }) => {
        this.isLoading.set(false);
        if (plansRes.success && plansRes.data) this.plans.set(plansRes.data);
        if (subsRes.success && subsRes.data) this.subscriptions.set(subsRes.data);
      },
      error: () => this.isLoading.set(false)
    });
  }

  countSubscribersForPlan(planId: number): number {
    return this.subscriptions().filter(s => s.status === 'ACTIVE' && s.plan?.id === planId).length;
  }

  editPlan(plan: SubscriptionPlan): void {
    this.activePlanToEdit = plan;
    this.editMonthly = Number(plan.priceMonthly ?? plan.priceInr ?? 0);
    this.editAnnual = Number(plan.priceAnnual ?? this.editMonthly * 10);
  }

  savePlan(): void {
    if (!this.activePlanToEdit) return;
    this.adminService.updatePlanPricing(this.activePlanToEdit.id, this.editMonthly, this.editAnnual).subscribe({
      next: (res) => {
        this.activePlanToEdit = null;
        if (res.success) {
          this.saveBanner.set('Plan pricing updated in database.');
          setTimeout(() => this.saveBanner.set(null), 3000);
          this.loadData();
        }
      }
    });
  }
}
