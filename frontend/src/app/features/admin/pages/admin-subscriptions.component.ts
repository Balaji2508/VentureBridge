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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <span class="badge-gold-subtle mb-2 d-inline-block">Billing Governance</span>
          <h3 class="font-serif fw-bold text-navy mb-1">Subscription Plans & Tier Pricing</h3>
          <p class="text-slate small mb-0">Manage live founder membership tiers in INR (₹) synced directly with Razorpay checkout</p>
        </div>
        <div class="mt-3 mt-md-0">
          <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2 small">
            ✓ Active Subscriptions: {{ subscriptions().length }}
          </span>
        </div>
      </div>

      @if (saveBanner()) {
        <div class="alert alert-success border-0 rounded-4 py-2 px-3 small mb-4">
          {{ saveBanner() }}
        </div>
      }

      @if (isLoading()) {
        <div class="text-center py-5">
          <div class="spinner-border text-gold" role="status"></div>
        </div>
      } @else {
        <div class="row g-4 mb-4">
          @for (plan of plans(); track plan.id) {
            <div class="col-lg-4">
              <div class="card border-0 shadow-sm rounded-4 p-4 bg-white h-100 border-top border-4"
                [style.border-top-color]="plan.code === 'PREMIUM' ? 'var(--color-navy)' : plan.code === 'GROWTH' ? 'var(--color-gold)' : '#10B981'">
                <div class="d-flex justify-content-between align-items-center mb-3">
                  <div>
                    <h5 class="font-serif fw-bold text-navy mb-1">{{ plan.name }}</h5>
                    <app-status-badge [status]="plan.isActive !== false ? 'ACTIVE' : 'INACTIVE'"></app-status-badge>
                  </div>
                  <span class="badge bg-light text-navy border small">
                    {{ countSubscribersForPlan(plan.id) }} Founders
                  </span>
                </div>

                <div class="mb-3">
                  <div class="fs-3 fw-bold text-navy">
                    {{ (plan.priceMonthly ?? plan.priceInr) | inrCurrency }} <small class="text-muted fs-6 fw-normal">/month</small>
                  </div>
                  <small class="text-slate">Annual: {{ (plan.priceAnnual ?? plan.priceInr * 10) | inrCurrency }}</small>
                </div>

                <ul class="list-unstyled text-slate small mb-4 flex-grow-1">
                  @for (f of plan.features; track f) {
                    <li class="mb-2 d-flex align-items-start gap-2">
                      <span class="text-success fw-bold">✓</span> <span>{{ f }}</span>
                    </li>
                  }
                </ul>

                <div class="d-flex gap-2 mt-auto pt-3 border-top">
                  <button type="button" class="btn btn-outline-navy btn-sm w-100 rounded-pill" (click)="editPlan(plan)">
                    Edit Pricing & Limits
                  </button>
                </div>
              </div>
            </div>
          } @empty {
            <div class="col-12">
              <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white">
                <div class="fs-1 text-gold mb-2">📋</div>
                <h5 class="fw-bold text-navy">No Subscription Plans Found</h5>
                <p class="text-slate small mb-0">No active plans are currently in the database. Please seed or configure plans.</p>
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
