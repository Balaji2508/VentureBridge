import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { AdminService, PlatformStats, AdminReportItem } from '../../../core/services/admin.service';
import { StartupService } from '../../../core/services/startup.service';
import { Startup } from '../../../core/models/startup.models';
import { PaymentReceipt } from '../../../core/models/payment.models';
import { User } from '../../../core/models/auth.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { RoleDisplayPipe } from '../../../shared/pipes/role-display.pipe';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, InrCurrencyPipe, IstDatePipe, RoleDisplayPipe, StatusBadgeComponent],
  template: `
    <div class="admin-workspace">
      <!-- Executive Governance Hero Banner -->
      <div class="vb-surface vb-hero-banner-admin p-4 mb-4 position-relative overflow-hidden">
        <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
          <div>
            <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span class="vb-eyebrow mb-0">SuperAdmin Executive Console</span>
              <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-1 small">
                Platform Operational
              </span>
            </div>
            <h2 class="font-serif fw-bold text-navy mb-1">
              Vanakam, {{ authService.currentUser()?.fullName || 'Administrator' }}
            </h2>
            <p class="text-slate small mb-0">
              Platform Governance &amp; Ecosystem Overview • Monitor INR subscription revenue, statutory MCA/PAN verifications, and platform activity
            </p>
          </div>

          <div class="d-flex flex-wrap gap-2">
            <a routerLink="/admin/analytics" class="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-1">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="20" x2="18" y2="10"></line><line x1="12" y1="20" x2="12" y2="4"></line><line x1="6" y1="20" x2="6" y2="14"></line></svg>
              Platform Analytics
            </a>
            <a routerLink="/admin/users" class="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-1">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
              Manage Users
            </a>
            <a routerLink="/admin/verifications" class="btn btn-gold btn-sm d-inline-flex align-items-center gap-1">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="m9 12 2 2 4-4"></path></svg>
              Verification Desk ({{ stats()?.pendingVerifications || 0 }})
            </a>
          </div>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger border-0 rounded-3 shadow-sm p-3 mb-4 d-flex justify-content-between align-items-center small">
          <span>{{ errorMessage() }}</span>
          <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-3" (click)="loadData()">Retry</button>
        </div>
      }

      @if (isLoading()) {
        <div class="row g-3 mb-4">
          @for (i of [1,2,3,4]; track i) {
            <div class="col-md-6 col-xl-3"><div class="vb-skeleton" style="height: 96px;"></div></div>
          }
        </div>
      } @else {
        <!-- 4 Executive Governance KPI Cards -->
        <div class="row g-3 mb-4">
          <div class="col-md-6 col-xl-3">
            <div class="vb-surface p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-slate small fw-semibold d-block">Platform Revenue (INR)</span>
                <h3 class="fw-bold text-gold font-mono mb-1 mt-1">{{ (stats()?.totalRevenueInr ?? stats()?.totalRevenue ?? 0) | inrCurrency }}</h3>
                <span class="small text-muted">{{ stats()?.activeSubscriptions || 0 }} Active Subscriptions</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-gold">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect width="20" height="12" x="2" y="6" rx="2"/>
                  <circle cx="12" cy="12" r="2"/>
                  <path d="M6 12h.01M18 12h.01"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-slate small fw-semibold d-block">Registered Users</span>
                <h3 class="fw-bold text-navy font-mono mb-1 mt-1">{{ stats()?.totalUsers || 0 }}</h3>
                <span class="small text-slate">
                  {{ stats()?.totalFounders || 0 }}F • {{ stats()?.totalInvestors || 0 }}I • {{ stats()?.totalCustomers || 0 }}C
                </span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-sapphire">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/>
                  <circle cx="9" cy="7" r="4"/>
                  <path d="M22 21v-2a4 4 0 0 0-3-3.87"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-slate small fw-semibold d-block">Startup Compliance</span>
                <h3 class="fw-bold text-success font-mono mb-1 mt-1">{{ stats()?.verifiedStartups || 0 }} / {{ stats()?.totalStartups || 0 }}</h3>
                <span class="small text-success fw-medium">{{ compliancePercentage() }}% Verified Entities</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-emerald">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>
                  <path d="m9 12 2 2 4-4"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-slate small fw-semibold d-block">Action Queue</span>
                <h3 class="fw-bold text-danger font-mono mb-1 mt-1">{{ stats()?.pendingVerifications || 0 }}</h3>
                <span class="small text-muted">
                  Filings • {{ stats()?.openReports || 0 }} Open Reports
                </span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-rose">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/>
                  <line x1="12" x2="12" y1="9" y2="13"/>
                  <line x1="12" x2="12.01" y1="17" y2="17"/>
                </svg>
              </div>
            </div>
          </div>
        </div>

        <!-- Analytics & Governance Telemetry Row -->
        <div class="row g-4 mb-4">
          <div class="col-lg-6">
            <div class="vb-surface p-4 h-100">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h5 class="font-serif fw-bold text-navy mb-0">Ecosystem Composition</h5>
                <a routerLink="/admin/users" class="small text-gold fw-semibold text-decoration-none">User Directory →</a>
              </div>

              <!-- User Role Breakdown Visual Bars -->
              <div class="d-flex flex-column gap-3 small mb-3">
                <div>
                  <div class="d-flex justify-content-between mb-1">
                    <span class="fw-semibold text-navy">Startup Founders</span>
                    <span class="fw-bold text-navy font-mono">{{ stats()?.totalFounders || 0 }} ({{ roleShare('founder') }}%)</span>
                  </div>
                  <div class="progress rounded-pill" style="height: 8px; background: var(--vb-bg-subtle);">
                    <div class="progress-bar rounded-pill" style="background: var(--vb-accent);" [style.width.%]="roleShare('founder')"></div>
                  </div>
                </div>

                <div>
                  <div class="d-flex justify-content-between mb-1">
                    <span class="fw-semibold text-navy">Institutional Investors</span>
                    <span class="fw-bold text-navy font-mono">{{ stats()?.totalInvestors || 0 }} ({{ roleShare('investor') }}%)</span>
                  </div>
                  <div class="progress rounded-pill" style="height: 8px; background: var(--vb-bg-subtle);">
                    <div class="progress-bar rounded-pill bg-success" [style.width.%]="roleShare('investor')"></div>
                  </div>
                </div>

                <div>
                  <div class="d-flex justify-content-between mb-1">
                    <span class="fw-semibold text-navy">Enterprise Customers</span>
                    <span class="fw-bold text-navy font-mono">{{ stats()?.totalCustomers || 0 }} ({{ roleShare('customer') }}%)</span>
                  </div>
                  <div class="progress rounded-pill" style="height: 8px; background: var(--vb-bg-subtle);">
                    <div class="progress-bar rounded-pill bg-warning" [style.width.%]="roleShare('customer')"></div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="col-lg-6">
            <div class="vb-surface p-4 h-100">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h5 class="font-serif fw-bold text-navy mb-0">Platform Activity Telemetry</h5>
                <a routerLink="/admin/analytics" class="small text-gold fw-semibold text-decoration-none">Deep Dive →</a>
              </div>
              <div class="row g-3 small">
                <div class="col-6">
                  <div class="p-3 rounded-3 vb-subtle-card">
                    <span class="text-muted d-block">B2B Products</span>
                    <strong class="fs-4 text-navy font-mono">{{ stats()?.totalProducts || 0 }}</strong>
                    <a routerLink="/admin/products" class="d-block text-gold text-decoration-none mt-1">Moderate Catalog →</a>
                  </div>
                </div>
                <div class="col-6">
                  <div class="p-3 rounded-3 vb-subtle-card">
                    <span class="text-muted d-block">Meetings &amp; Demos</span>
                    <strong class="fs-4 text-navy font-mono">{{ stats()?.totalAppointments || 0 }}</strong>
                    <a routerLink="/admin/appointments" class="d-block text-gold text-decoration-none mt-1">View Schedule →</a>
                  </div>
                </div>
                <div class="col-6">
                  <div class="p-3 rounded-3 vb-subtle-card">
                    <span class="text-muted d-block">Pitch Deck Requests</span>
                    <strong class="fs-4 text-navy font-mono">{{ stats()?.totalPitchRequests || 0 }}</strong>
                    <a routerLink="/admin/subscriptions" class="d-block text-gold text-decoration-none mt-1">Plan Tiers →</a>
                  </div>
                </div>
                <div class="col-6">
                  <div class="p-3 rounded-3 vb-subtle-card">
                    <span class="text-muted d-block">Enterprise Enquiries</span>
                    <strong class="fs-4 text-navy font-mono">{{ stats()?.totalEnquiries || 0 }}</strong>
                    <a routerLink="/admin/payments" class="d-block text-gold text-decoration-none mt-1">Payment Ledger →</a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <!-- Operational Queues Section -->
        <div class="vb-surface p-4">
          <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3 pb-2 border-bottom">
            <div class="vb-segmented">
              <button
                type="button"
                [class.active]="activeQueueTab() === 'verifications'"
                (click)="activeQueueTab.set('verifications')">
                Startup Verifications ({{ verifications().length }})
              </button>
              <button
                type="button"
                [class.active]="activeQueueTab() === 'users'"
                (click)="activeQueueTab.set('users')">
                Recent Users ({{ users().length }})
              </button>
              <button
                type="button"
                class="btn btn-sm rounded-pill px-3 fw-semibold"
                [ngClass]="activeQueueTab() === 'payments' ? 'btn-navy' : 'btn-light border-0 text-slate'"
                (click)="activeQueueTab.set('payments')">
                Razorpay Ledger ({{ payments().length }})
              </button>
              <button
                type="button"
                class="btn btn-sm rounded-pill px-3 fw-semibold"
                [ngClass]="activeQueueTab() === 'reports' ? 'btn-navy' : 'btn-light border-0 text-slate'"
                (click)="activeQueueTab.set('reports')">
                Reports ({{ reports().length }})
              </button>
            </div>

            <input
              type="text"
              class="form-control form-control-sm rounded-pill px-3"
              style="max-width: 220px;"
              placeholder="Search queue..."
              [(ngModel)]="queueSearch" />
          </div>

          <!-- Verification Filings Queue -->
          @if (activeQueueTab() === 'verifications') {
            @if (filteredVerifications().length === 0) {
              <div class="vb-empty-state p-4 text-center">
                <p class="text-slate small mb-0">No startup verification records match your search.</p>
              </div>
            } @else {
              <div class="table-responsive">
                <table class="table table-hover align-middle vb-table mb-0 small">
                  <thead>
                    <tr>
                      <th>Venture Entity</th>
                      <th>Founder</th>
                      <th>CIN / Company PAN</th>
                      <th>Status</th>
                      <th class="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (st of filteredVerifications().slice(0, 8); track st.id) {
                      <tr>
                        <td>
                          <div class="fw-bold text-navy">{{ st.name }}</div>
                          <div class="text-muted" style="font-size: 0.72rem;">{{ st.industry }} • {{ st.entityType || 'Company' }}</div>
                        </td>
                        <td class="text-slate">{{ st.founderName }}</td>
                        <td>
                          <div class="font-monospace text-navy">{{ st.cinLlpin || '—' }}</div>
                          <div class="font-monospace text-muted" style="font-size: 0.72rem;">{{ st.companyPan || '—' }}</div>
                        </td>
                        <td><app-status-badge [status]="st.verificationStatus"></app-status-badge></td>
                        <td class="text-end">
                          <a routerLink="/admin/verifications" class="btn btn-gold btn-sm rounded-pill px-3 py-1">
                            Review Filing →
                          </a>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          }

          <!-- Recent Users Queue -->
          @if (activeQueueTab() === 'users') {
            <div class="table-responsive">
              <table class="table table-hover align-middle vb-table mb-0 small">
                <thead>
                  <tr>
                    <th>Account</th>
                    <th>Role</th>
                    <th>Location</th>
                    <th>Status</th>
                    <th class="text-end">Governance</th>
                  </tr>
                </thead>
                <tbody>
                  @for (u of filteredUsers(); track u.id) {
                    <tr>
                      <td>
                        <div class="fw-bold text-navy">{{ u.fullName }}</div>
                        <div class="text-muted" style="font-size: 0.72rem;">{{ u.email }}</div>
                      </td>
                      <td><span class="badge bg-light text-navy border">{{ u.primaryRole | roleDisplay }}</span></td>
                      <td class="text-slate">{{ u.city || 'India' }}{{ u.state ? ', ' + u.state : '' }}</td>
                      <td>
                        <app-status-badge [status]="u.isActive !== false ? 'ACTIVE' : 'INACTIVE'"></app-status-badge>
                      </td>
                      <td class="text-end">
                        <a routerLink="/admin/users" class="btn btn-outline-navy btn-sm rounded-pill px-3 py-1">Manage</a>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }

          <!-- Razorpay Payments Queue -->
          @if (activeQueueTab() === 'payments') {
            @if (payments().length === 0) {
              <div class="vb-empty-state p-4 text-center">
                <p class="text-slate small mb-0">No Razorpay payment records logged yet.</p>
              </div>
            } @else {
              <div class="table-responsive">
                <table class="table table-hover align-middle vb-table mb-0 small">
                  <thead>
                    <tr>
                      <th>Invoice / Ref</th>
                      <th>Subscriber</th>
                      <th>Plan</th>
                      <th>Amount (INR)</th>
                      <th>Status</th>
                      <th class="text-end">Date (IST)</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (p of payments(); track p.transactionId) {
                      <tr>
                        <td class="font-monospace fw-bold text-navy">{{ p.invoiceNumber || p.transactionId }}</td>
                        <td class="text-navy">{{ p.userName || p.customerName || 'Founder' }}</td>
                        <td><span class="badge bg-light text-navy border">{{ p.planName }}</span></td>
                        <td class="fw-bold text-gold">{{ p.amountInr | inrCurrency }}</td>
                        <td><app-status-badge [status]="p.status"></app-status-badge></td>
                        <td class="text-end text-slate">{{ p.date | istDate:'datetime' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          }

          <!-- Reports Queue -->
          @if (activeQueueTab() === 'reports') {
            @if (reports().length === 0) {
              <div class="vb-empty-state p-4 text-center">
                <div class="vb-empty-icon mb-2">
                  <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="m9 12 2 2 4-4"></path></svg>
                </div>
                <p class="text-slate small mb-0">Zero open complaints or moderation reports at this moment.</p>
              </div>
            } @else {
              <div class="table-responsive">
                <table class="table table-hover align-middle vb-table mb-0 small">
                  <thead>
                    <tr>
                      <th>Reporter</th>
                      <th>Target</th>
                      <th>Reason</th>
                      <th>Status</th>
                      <th class="text-end">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (rep of reports(); track rep.id) {
                      <tr>
                        <td class="fw-bold text-navy">{{ rep.reporterName }}</td>
                        <td class="text-navy">{{ rep.targetEntity }}</td>
                        <td class="text-slate">{{ rep.reason }}</td>
                        <td><app-status-badge [status]="rep.status"></app-status-badge></td>
                        <td class="text-end">
                          <a routerLink="/admin/reports" class="btn btn-outline-navy btn-sm rounded-pill px-3 py-1">Inspect</a>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          }
        </div>
      }
    </div>
  `
})
export class AdminDashboardComponent implements OnInit {
  authService = inject(AuthService);
  private adminService = inject(AdminService);
  private startupService = inject(StartupService);

  stats = signal<PlatformStats | null>(null);
  verifications = signal<Startup[]>([]);
  users = signal<User[]>([]);
  payments = signal<PaymentReceipt[]>([]);
  reports = signal<AdminReportItem[]>([]);

  isLoading = signal<boolean>(true);
  errorMessage = signal<string | null>(null);
  activeQueueTab = signal<'verifications' | 'users' | 'payments' | 'reports'>('verifications');
  queueSearch = '';

  compliancePercentage = computed(() => {
    const total = this.stats()?.totalStartups || 0;
    const verified = this.stats()?.verifiedStartups || 0;
    return total > 0 ? Math.round((verified / total) * 100) : 0;
  });

  filteredVerifications = computed(() => {
    const q = this.queueSearch.trim().toLowerCase();
    return this.verifications().filter(v =>
      !q ||
      v.name.toLowerCase().includes(q) ||
      (v.founderName && v.founderName.toLowerCase().includes(q)) ||
      (v.cinLlpin && v.cinLlpin.toLowerCase().includes(q))
    );
  });

  filteredUsers = computed(() => {
    const q = this.queueSearch.trim().toLowerCase();
    return this.users().filter(u =>
      !q || u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      stats: this.adminService.getStats().pipe(catchError(() => of(null))),
      verifications: this.startupService.getAdminVerifications('ALL').pipe(catchError(() => of(null))),
      users: this.adminService.getUsers(undefined, undefined, 0, 8).pipe(catchError(() => of(null))),
      payments: this.adminService.getRecentPayments(8).pipe(catchError(() => of(null))),
      reports: this.adminService.getReports().pipe(catchError(() => of(null)))
    }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.stats?.success && res.stats.data) this.stats.set(res.stats.data);
        if (res.verifications?.success && res.verifications.data) this.verifications.set(res.verifications.data);
        if (res.users?.success && res.users.data) this.users.set(res.users.data.content || []);
        if (res.payments?.success && res.payments.data) this.payments.set(res.payments.data);
        if (res.reports?.success && res.reports.data) this.reports.set(res.reports.data);
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set('Could not load governance dashboard data.');
      }
    });
  }

  roleShare(role: 'founder' | 'investor' | 'customer'): number {
    const s = this.stats();
    if (!s) return 0;
    const total = (s.totalFounders || 0) + (s.totalInvestors || 0) + (s.totalCustomers || 0);
    if (total === 0) return 0;
    const count = role === 'founder' ? s.totalFounders : (role === 'investor' ? s.totalInvestors : s.totalCustomers);
    return Math.round(((count || 0) / total) * 100);
  }
}
