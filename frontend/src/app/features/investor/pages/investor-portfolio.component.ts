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
      <!-- Page Header + Segmented Sub-Navigation -->
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Holdings &amp; Allocation</div>
          <h1 class="vb-page-title">Investment Portfolio &amp; Mandate</h1>
          <p class="vb-page-subtitle">Track deployed capital, portfolio holdings, and your active investment thesis</p>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2">
          <div class="vb-segmented" role="tablist" aria-label="Portfolio sections">
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="activeSection() === 'investments'"
              class="btn btn-sm"
              [class.active]="activeSection() === 'investments'"
              (click)="activeSection.set('investments')">
              My Investments
            </button>
            <button
              type="button"
              role="tab"
              [attr.aria-selected]="activeSection() === 'interests'"
              class="btn btn-sm"
              [class.active]="activeSection() === 'interests'"
              (click)="activeSection.set('interests')">
              Investment Interests
            </button>
          </div>

          <span class="status-badge status-accepted tabular-nums">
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
            <div class="vb-surface p-4 h-100">
              <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem; letter-spacing: 0.04em;">Total Capital Deployed</small>
              <div class="fs-4 fw-bold text-navy font-mono mt-1">{{ totalInvested | inrCurrency }}</div>
              <small class="text-success small mt-1 d-block">Across {{ companies().length }} Portfolio Entities</small>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface p-4 h-100">
              <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem; letter-spacing: 0.04em;">Current Holding Value</small>
              <div class="fs-4 fw-bold text-gold font-mono mt-1">{{ totalValue | inrCurrency }}</div>
              <small class="text-success small mt-1 d-block">+138% Unrealized Gain</small>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface p-4 h-100">
              <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem; letter-spacing: 0.04em;">Net IRR Estimate</small>
              <div class="fs-4 fw-bold text-success font-mono mt-1">34.2%</div>
              <small class="text-muted small mt-1 d-block">Weighted Annualized</small>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface p-4 h-100">
              <small class="text-muted text-uppercase fw-semibold" style="font-size: 0.72rem; letter-spacing: 0.04em;">MCA Compliance</small>
              <div class="fs-4 fw-bold text-navy font-mono mt-1">100%</div>
              <small class="text-success small mt-1 d-block">All SH-7 &amp; PAS-3 Filed</small>
            </div>
          </div>
        </div>

        <!-- Portfolio Holdings Table -->
        <div class="vb-surface overflow-hidden">
          <div class="p-4 border-bottom d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
            <h5 class="fw-semibold text-navy mb-0">Active Equity Holdings</h5>
            <span class="text-slate small">All figures in Indian Rupees (INR)</span>
          </div>
          <div class="table-responsive">
            <table class="table vb-table align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-4">Venture Entity</th>
                  <th>Sector</th>
                  <th>Invested (INR)</th>
                  <th>Holding Value</th>
                  <th>Equity %</th>
                  <th>MOIC</th>
                  <th class="text-end pe-4">Status</th>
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
