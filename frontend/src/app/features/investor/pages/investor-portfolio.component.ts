import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { InvestorInterestsComponent } from './investor-interests.component';

interface PortfolioCompany {
  id: number;
  name: string;
  sector: string;
  investedDate: string;
  investedAmountInr: number;
  currentValuationInr: number;
  equityPercent: number;
  currentValueInr: number;
  moic: number;
  status: 'ACTIVE' | 'GROWTH' | 'PROFITABLE';
}

@Component({
  selector: 'app-investor-portfolio',
  standalone: true,
  imports: [CommonModule, InrCurrencyPipe, InvestorInterestsComponent],
  template: `
    <div class="investor-portfolio-page">
      <!-- Page Header + Subtle Pill Sub-Navigation -->
      <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3 mb-4 pb-3 border-bottom">
        <div>
          <h3 class="font-serif fw-bold text-navy mb-1">Investment Portfolio & Holdings</h3>
          <p class="text-slate small mb-0">Track active capital deployed, portfolio valuations, and your investment interests</p>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2">
          <!-- Subtle Pill / Tag Sub-Navigation -->
          <div class="portfolio-subnav d-inline-flex align-items-center gap-1 p-1 rounded-pill border" role="tablist" aria-label="Portfolio sections">
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="activeSection() === 'investments'"
              class="portfolio-pill-tab btn btn-sm rounded-pill px-3 py-1 fw-semibold"
              [class.active]="activeSection() === 'investments'"
              (click)="activeSection.set('investments')">
              My Investments
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="activeSection() === 'interests'"
              class="portfolio-pill-tab portfolio-interest-tag btn btn-sm rounded-pill px-3 py-1 fw-semibold d-inline-flex align-items-center gap-2"
              [class.active]="activeSection() === 'interests'"
              (click)="activeSection.set('interests')">
              <span class="interest-dot"></span>
              <span>Investment Interests</span>
            </button>
          </div>

          <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2 small">
            Portfolio MOIC: 2.38x
          </span>
        </div>
      </div>

      <!-- TAB 1: MY INVESTMENTS -->
      @if (activeSection() === 'investments') {
        <!-- Subtle Active Mandate Snapshot Bar -->
        @if (profileSummary()) {
          <div class="mandate-snapshot-bar rounded-4 px-4 py-3 mb-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-2">
            <div class="d-flex flex-wrap align-items-center gap-2 small">
              <span class="text-navy fw-semibold">Active Investment Interests:</span>
              @for (sec of sectorTags(); track sec) {
                <span class="badge bg-light text-navy border rounded-pill px-2 py-1">{{ sec }}</span>
              }
              <span class="text-muted d-none d-sm-inline">•</span>
              <span class="text-gold fw-semibold">
                {{ (profileSummary()?.investmentRangeMin || 2500000) | inrCurrency }} – {{ (profileSummary()?.investmentRangeMax || 50000000) | inrCurrency }}
              </span>
            </div>
            <button
              type="button"
              class="btn btn-sm btn-link text-gold p-0 text-decoration-none fw-semibold flex-shrink-0"
              (click)="activeSection.set('interests')">
              Manage Investment Interests →
            </button>
          </div>
        }

        <!-- Macro Portfolio Metrics in INR -->
        <div class="row g-4 mb-4">
          <div class="col-md-6 col-xl-3">
            <div class="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
              <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem;">TOTAL CAPITAL DEPLOYED</small>
              <div class="fs-4 fw-bold text-navy mt-1">{{ totalInvested | inrCurrency }}</div>
              <small class="text-success small mt-1 d-block">Across {{ companies().length }} Portfolio Entities</small>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
              <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem;">CURRENT HOLDING VALUE</small>
              <div class="fs-4 fw-bold text-gold mt-1">{{ totalValue | inrCurrency }}</div>
              <small class="text-success small mt-1 d-block">+138% Unrealized Gain</small>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
              <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem;">NET IRR ESTIMATE</small>
              <div class="fs-4 fw-bold text-success mt-1">34.2%</div>
              <small class="text-muted small mt-1 d-block">Weighted Annualized</small>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="card border-0 shadow-sm rounded-4 p-4 bg-white h-100">
              <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem;">MCA COMPLIANCE</small>
              <div class="fs-4 fw-bold text-navy mt-1">100%</div>
              <small class="text-success small mt-1 d-block">All SH-7 & PAS-3 Filed</small>
            </div>
          </div>
        </div>

        <!-- Portfolio Holdings Table -->
        <div class="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
          <div class="p-4 border-bottom d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
            <h5 class="fw-bold text-navy mb-0">Active Equity Holdings</h5>
            <span class="text-slate small">All figures in Indian Rupees (INR)</span>
          </div>
          <div class="table-responsive">
            <table class="table align-middle mb-0">
              <thead class="bg-light">
                <tr class="small text-navy">
                  <th class="ps-4">VENTURE ENTITY</th>
                  <th>SECTOR</th>
                  <th>INVESTED (INR)</th>
                  <th>HOLDING VALUE</th>
                  <th>EQUITY %</th>
                  <th>MOIC</th>
                  <th class="text-end pe-4">STATUS</th>
                </tr>
              </thead>
              <tbody>
                @for (comp of companies(); track comp.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-bold text-navy">{{ comp.name }}</div>
                      <small class="text-muted">Invested: {{ comp.investedDate }}</small>
                    </td>
                    <td class="text-slate small">{{ comp.sector }}</td>
                    <td class="text-navy small fw-semibold">{{ comp.investedAmountInr | inrCurrency }}</td>
                    <td class="text-gold small fw-bold">{{ comp.currentValueInr | inrCurrency }}</td>
                    <td class="text-navy small font-monospace">{{ comp.equityPercent }}%</td>
                    <td>
                      <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill font-monospace">
                        {{ comp.moic }}x
                      </span>
                    </td>
                    <td class="text-end pe-4">
                      <span class="badge bg-light text-navy border rounded-pill small">
                        {{ comp.status }}
                      </span>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 2: INVESTMENT INTERESTS -->
      @if (activeSection() === 'interests') {
        <app-investor-interests
          [embedded]="true"
          (preferencesUpdated)="onInterestsUpdated($event)">
        </app-investor-interests>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      max-width: 100%;
      min-width: 0;
    }

    .investor-portfolio-page {
      width: 100%;
      max-width: 100%;
      min-width: 0;
      overflow-x: hidden;
    }

    .portfolio-subnav {
      background-color: var(--color-bg-secondary);
      border-color: var(--border-color) !important;
      flex-wrap: wrap;
    }

    .portfolio-pill-tab {
      color: var(--color-text-secondary);
      background-color: transparent;
      border: 1px solid transparent;
      font-size: 0.82rem;
      transition: all 0.2s ease;
    }

    .portfolio-pill-tab:hover {
      color: var(--color-gold-dark);
      background-color: rgba(197, 138, 40, 0.08);
    }

    .portfolio-pill-tab.active {
      background-color: #101D36;
      color: #FFFFFF !important;
      box-shadow: 0 2px 8px rgba(16, 29, 54, 0.14);
    }

    .portfolio-interest-tag .interest-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background-color: #10B981;
      display: inline-block;
    }

    .portfolio-interest-tag.active {
      background: linear-gradient(135deg, rgba(197, 138, 40, 0.16), rgba(16, 185, 129, 0.14));
      color: var(--color-text-primary) !important;
      border: 1px solid rgba(197, 138, 40, 0.45);
      box-shadow: 0 2px 8px rgba(197, 138, 40, 0.12);
    }

    .mandate-snapshot-bar {
      background-color: var(--color-card-subtle);
      border: 1px solid var(--border-color);
    }

    :host-context([data-theme="dark"]) .portfolio-subnav {
      background-color: #171F30 !important;
      border-color: #344155 !important;
    }

    :host-context([data-theme="dark"]) .portfolio-pill-tab {
      color: #AAB5C5;
    }

    :host-context([data-theme="dark"]) .portfolio-pill-tab.active {
      background-color: #222E42;
      color: #E9B85F !important;
      border-color: rgba(233, 184, 95, 0.45);
    }

    :host-context([data-theme="dark"]) .portfolio-interest-tag.active {
      background: rgba(233, 184, 95, 0.16);
      color: #E9B85F !important;
      border-color: #E9B85F;
    }

    :host-context([data-theme="dark"]) .mandate-snapshot-bar {
      background-color: #171F30 !important;
      border-color: #344155 !important;
    }
  `]
})
export class InvestorPortfolioComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private http = inject(HttpClient);

  activeSection = signal<'investments' | 'interests'>('investments');
  profileSummary = signal<any>(null);

  companies = signal<PortfolioCompany[]>([
    {
      id: 1,
      name: 'NexusAI Bharat Pvt Ltd',
      sector: 'Enterprise AI',
      investedDate: 'Jan 2025',
      investedAmountInr: 15000000, // ₹1.5 Cr
      currentValuationInr: 180000000, // ₹18 Cr
      equityPercent: 8.5,
      currentValueInr: 32250000, // ₹3.225 Cr (2.15x)
      moic: 2.15,
      status: 'GROWTH'
    },
    {
      id: 2,
      name: 'KisanPay Agritech Ltd',
      sector: 'AgriTech & Payments',
      investedDate: 'Aug 2024',
      investedAmountInr: 25000000, // ₹2.5 Cr
      currentValuationInr: 320000000, // ₹32 Cr
      equityPercent: 7.8,
      currentValueInr: 64000000, // ₹6.40 Cr (2.56x)
      moic: 2.56,
      status: 'ACTIVE'
    },
    {
      id: 3,
      name: 'Vidyut Mobility Systems',
      sector: 'EV Fleet Infrastructure',
      investedDate: 'Mar 2025',
      investedAmountInr: 30000000, // ₹3.0 Cr
      currentValuationInr: 450000000, // ₹45 Cr
      equityPercent: 6.6,
      currentValueInr: 72600000, // ₹7.26 Cr (2.42x)
      moic: 2.42,
      status: 'PROFITABLE'
    }
  ]);

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['tab'] === 'interests') {
        this.activeSection.set('interests');
      } else if (params['tab'] === 'investments') {
        this.activeSection.set('investments');
      }
    });

    this.loadProfileSummary();
  }

  loadProfileSummary(): void {
    this.http.get<any>(`${environment.apiUrl}/investor/profile`).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.profileSummary.set(res.data);
        }
      }
    });
  }

  onInterestsUpdated(updatedProfile: any): void {
    this.profileSummary.set(updatedProfile);
  }

  sectorTags(): string[] {
    const raw = this.profileSummary()?.targetIndustries || '';
    return raw.split(',').map((s: string) => s.trim()).filter(Boolean).slice(0, 4);
  }

  get totalInvested(): number {
    return this.companies().reduce((acc, c) => acc + c.investedAmountInr, 0);
  }

  get totalValue(): number {
    return this.companies().reduce((acc, c) => acc + c.currentValueInr, 0);
  }
}
