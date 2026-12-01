import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';
import { AdminService, PlatformStats } from '../../../core/services/admin.service';
import { StartupService } from '../../../core/services/startup.service';
import { Startup } from '../../../core/models/startup.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-admin-analytics',
  standalone: true,
  imports: [CommonModule, InrCurrencyPipe],
  template: `
    <div class="admin-analytics-page">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <span class="badge-gold-subtle mb-2 d-inline-block">Ecosystem Telemetry</span>
          <h3 class="font-serif fw-bold text-navy mb-1">Platform Analytics & Growth Intelligence</h3>
          <p class="text-slate small mb-0">Real-time user composition, statutory compliance rates, and capital volume in INR (₹)</p>
        </div>
        <div class="mt-3 mt-md-0">
          <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2 small">
            Live Database Telemetry
          </span>
        </div>
      </div>

      <!-- Key KPI Cards -->
      <div class="row g-4 mb-4">
        <div class="col-md-3">
          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white">
            <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem;">GROSS PLATFORM REVENUE</small>
            <div class="fs-4 fw-bold text-gold mt-1">
              {{ (stats()?.totalRevenueInr ?? stats()?.totalRevenue ?? 0) | inrCurrency }}
            </div>
            <small class="text-success small mt-1 d-block">{{ stats()?.activeSubscriptions || 0 }} Active Subscriptions</small>
          </div>
        </div>

        <div class="col-md-3">
          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white">
            <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem;">TOTAL REGISTERED USERS</small>
            <div class="fs-4 fw-bold text-navy mt-1">{{ stats()?.totalUsers || 0 }}</div>
            <small class="text-slate small mt-1 d-block">
              {{ stats()?.totalFounders || 0 }} Founders • {{ stats()?.totalInvestors || 0 }} Investors • {{ stats()?.totalCustomers || 0 }} Customers
            </small>
          </div>
        </div>

        <div class="col-md-3">
          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white">
            <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem;">MCA VERIFIED VENTURES</small>
            <div class="fs-4 fw-bold text-success mt-1">{{ stats()?.verifiedStartups || 0 }}</div>
            <small class="text-slate small mt-1 d-block">Of {{ stats()?.totalStartups || 0 }} total registered</small>
          </div>
        </div>

        <div class="col-md-3">
          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white">
            <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem;">ENGAGEMENT ACTIVITY</small>
            <div class="fs-4 fw-bold text-navy mt-1">{{ stats()?.totalAppointments || 0 }}</div>
            <small class="text-slate small mt-1 d-block">{{ stats()?.totalPitchRequests || 0 }} Pitch Requests • {{ stats()?.totalEnquiries || 0 }} RFPs</small>
          </div>
        </div>
      </div>

      <!-- Distribution Visuals Computed from Live Backend Data -->
      <div class="row g-4">
        <div class="col-lg-6">
          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <h5 class="font-serif fw-bold text-navy mb-3">Venture Sector Distribution</h5>
            @for (sec of sectorStats(); track sec.name) {
              <div class="mb-3">
                <div class="d-flex justify-content-between small text-navy fw-semibold mb-1">
                  <span>{{ sec.name }} ({{ sec.count }} ventures)</span>
                  <span>{{ sec.funding | inrCurrency }}</span>
                </div>
                <div class="progress rounded-pill" style="height: 8px; background-color: var(--color-bg-secondary);">
                  <div class="progress-bar rounded-pill" [style.width.%]="sec.percent" style="background-color: var(--color-gold);"></div>
                </div>
              </div>
            } @empty {
              <p class="text-slate small mb-0">No startup sector data available yet.</p>
            }
          </div>
        </div>

        <div class="col-lg-6">
          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
            <h5 class="font-serif fw-bold text-navy mb-3">Geographic Hubs (India)</h5>
            <div class="row g-3">
              @for (hub of hubStats(); track hub.city) {
                <div class="col-6">
                  <div class="p-3 rounded-4 border" style="background-color: var(--color-bg-subtle);">
                    <div class="fs-6 fw-bold text-navy">{{ hub.city }}</div>
                    <small class="text-gold fw-semibold">{{ hub.count }} Startup{{ hub.count === 1 ? '' : 's' }} ({{ hub.percent }}%)</small>
                  </div>
                </div>
              } @empty {
                <div class="col-12"><p class="text-slate small mb-0">No city data available yet.</p></div>
              }
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AdminAnalyticsComponent implements OnInit {
  private adminService = inject(AdminService);
  private startupService = inject(StartupService);

  stats = signal<PlatformStats | null>(null);
  startups = signal<Startup[]>([]);

  sectorStats = computed(() => {
    const list = this.startups();
    if (!list.length) return [];
    const map = new Map<string, { count: number; funding: number }>();
    for (const s of list) {
      const key = s.industry || 'Other';
      const cur = map.get(key) || { count: 0, funding: 0 };
      cur.count += 1;
      cur.funding += Number(s.fundingAmountRequired || 0);
      map.set(key, cur);
    }
    return Array.from(map.entries()).map(([name, val]) => ({
      name,
      count: val.count,
      funding: val.funding,
      percent: Math.round((val.count / list.length) * 100)
    }));
  });

  hubStats = computed(() => {
    const list = this.startups();
    if (!list.length) return [];
    const map = new Map<string, number>();
    for (const s of list) {
      const city = s.city || 'India';
      map.set(city, (map.get(city) || 0) + 1);
    }
    return Array.from(map.entries()).map(([city, count]) => ({
      city,
      count,
      percent: Math.round((count / list.length) * 100)
    }));
  });

  ngOnInit(): void {
    forkJoin({
      statsRes: this.adminService.getStats(),
      startupsRes: this.startupService.getAdminVerifications('ALL')
    }).subscribe({
      next: ({ statsRes, startupsRes }) => {
        if (statsRes.success && statsRes.data) this.stats.set(statsRes.data);
        if (startupsRes.success && startupsRes.data) this.startups.set(startupsRes.data);
      }
    });
  }
}
