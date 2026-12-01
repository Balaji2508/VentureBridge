import { Component, EventEmitter, Input, OnInit, Output, inject, signal, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-investor-interests',
  standalone: true,
  imports: [CommonModule, FormsModule, InrCurrencyPipe],
  template: `
    <div class="investor-interests-page">
      @if (!embedded) {
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom" style="border-color: var(--border-color) !important;">
          <div class="d-flex align-items-start gap-3">
            <div class="interest-header-icon flex-shrink-0" aria-hidden="true">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <circle cx="12" cy="12" r="6"></circle>
                <circle cx="12" cy="12" r="2"></circle>
              </svg>
            </div>
            <div>
              <h3 class="fw-bold text-navy mb-1">Investment Mandate & Preferences</h3>
              <p class="text-slate small mb-0">Define your investment thesis, target sectors, and check size in INR (₹)</p>
            </div>
          </div>
          <div class="mt-3 mt-md-0">
            @if (isSaved()) {
              <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2">
                ✓ Preferences Synced
              </span>
            }
          </div>
        </div>
      } @else {
        <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
          <div class="d-flex align-items-center gap-2">
            <span class="interest-header-icon-sm flex-shrink-0" aria-hidden="true">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                <circle cx="12" cy="12" r="10"></circle>
                <circle cx="12" cy="12" r="6"></circle>
                <circle cx="12" cy="12" r="2"></circle>
              </svg>
            </span>
            <div>
              <h5 class="fw-bold text-navy mb-0">Investment Mandate & Preferences</h5>
              <p class="text-slate small mb-0">View and update your target sectors, preferred stages, and INR check size range</p>
            </div>
          </div>
          @if (isSaved()) {
            <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2 align-self-start">
              ✓ Preferences Synced
            </span>
          }
        </div>
      }

      @if (saveError()) {
        <div class="alert alert-danger border-0 rounded-4 shadow-sm py-2 px-3 mb-3 small d-flex justify-content-between align-items-center">
          <span>{{ saveError() }}</span>
          <button type="button" class="btn-close btn-sm" (click)="saveError.set(null)"></button>
        </div>
      }

      @if (isLoading()) {
        <div class="card border-0 shadow-sm rounded-4 p-5 text-center vb-dash-card">
          <div class="spinner-border text-gold mx-auto" role="status"></div>
          <div class="text-slate small mt-2">Loading your investment preferences...</div>
        </div>
      } @else {
        <div class="row g-4">
          <div class="col-lg-8">
            <div class="card border-0 shadow-sm rounded-4 p-4 vb-dash-card mb-4">
              <h5 class="fw-bold text-navy mb-2">Target Sectors & Verticals</h5>
              <p class="text-slate small mb-3">Select industries where your fund actively deploys capital:</p>

              <div class="row g-2 mb-4">
                @for (sec of availableSectors(); track sec) {
                  <div class="col-md-4 col-sm-6">
                    <div
                      class="p-3 rounded-3 border cursor-pointer sector-card transition-all"
                      [class.sector-selected]="isSectorSelected(sec)"
                      (click)="toggleSector(sec)">
                      <div class="d-flex align-items-center justify-content-between gap-2">
                        <span class="fw-semibold small sector-label text-truncate">{{ sec }}</span>
                        <span class="small fw-bold sector-icon">{{ isSectorSelected(sec) ? '✓' : '+' }}</span>
                      </div>
                    </div>
                  </div>
                }
              </div>

              <h5 class="fw-bold text-navy mb-3">Preferred Investment Stages</h5>
              <div class="d-flex flex-wrap gap-2 mb-4">
                @for (stg of stages; track stg.id) {
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill px-3 py-2 border transition-all"
                    [ngClass]="isStageSelected(stg.id) ? 'btn-gold text-white shadow-sm' : 'btn-stage-unselected'"
                    (click)="toggleStage(stg.id)">
                    <span class="me-1">{{ isStageSelected(stg.id) ? '✓' : '+' }}</span>
                    <span>{{ stg.label }}</span>
                  </button>
                }
              </div>

              <h5 class="fw-bold text-navy mb-3">Check Size & Ticket Range (INR)</h5>
              <div class="row g-3 mb-4">
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Minimum Check Size (₹)</label>
                  <div class="input-group">
                    <span class="input-group-text fw-bold">₹</span>
                    <input
                      type="number"
                      class="form-control"
                      [(ngModel)]="ticketMin"
                      (ngModelChange)="validateRange()"
                      step="500000"
                      min="0"
                      [class.is-invalid]="rangeError()" />
                  </div>
                  <small class="text-slate">{{ ticketMin | inrCurrency }}</small>
                </div>

                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Maximum Check Size (₹)</label>
                  <div class="input-group">
                    <span class="input-group-text fw-bold">₹</span>
                    <input
                      type="number"
                      class="form-control"
                      [(ngModel)]="ticketMax"
                      (ngModelChange)="validateRange()"
                      step="5000000"
                      min="0"
                      [class.is-invalid]="rangeError()" />
                  </div>
                  <small class="text-slate">{{ ticketMax | inrCurrency }}</small>
                </div>

                @if (rangeError()) {
                  <div class="col-12">
                    <div class="invalid-feedback d-block small">{{ rangeError() }}</div>
                  </div>
                }
              </div>

              <div class="mb-4">
                <label class="form-label small fw-semibold text-navy">Investment Thesis & Focus Notes</label>
                <textarea
                  rows="3"
                  class="form-control rounded-3"
                  [(ngModel)]="thesisBio"
                  placeholder="Describe your sector thesis, preferred founder profile, and value-add capabilities..."></textarea>
              </div>

              <div class="d-flex justify-content-end">
                <button
                  type="button"
                  class="btn btn-gold rounded-pill px-5 py-2 fw-semibold"
                  (click)="savePreferences()"
                  [disabled]="isSaving()">
                  {{ isSaving() ? 'Saving Mandate...' : 'Update Investment Mandate' }}
                </button>
              </div>
            </div>
          </div>

          <!-- Sidebar Summary / Deal Match Matrix -->
          <div class="col-lg-4">
            <div class="card border-0 shadow-sm rounded-4 p-4 vb-dash-card mb-4">
              <h6 class="fw-bold text-navy mb-3">Thesis Matching Engine</h6>
              <div class="p-3 rounded-3 mb-3 small" style="background-color: var(--color-bg-secondary); border: 1px solid var(--border-color);">
                @if (investorProfile()?.firmName) {
                  <div class="text-muted mb-1">Investment Firm:</div>
                  <div class="fw-bold text-navy mb-2">{{ investorProfile()?.firmName }}</div>
                }

                <div class="text-muted mb-1">Active Verticals Selected:</div>
                <div class="fw-bold text-navy mb-2">{{ selectedSectors.length }} Sectors</div>

                <div class="text-muted mb-1">Preferred Stages:</div>
                <div class="d-flex flex-wrap gap-1 mb-2">
                  @for (stg of selectedStages; track stg) {
                    <span class="badge bg-light text-navy border rounded-pill" style="font-size: 0.68rem;">{{ formatStageLabel(stg) }}</span>
                  } @empty {
                    <span class="text-muted">Any stage</span>
                  }
                </div>

                <div class="text-muted mb-1">Target Check Size:</div>
                <div class="fw-bold text-gold mb-2">
                  {{ ticketMin | inrCurrency }} – {{ ticketMax | inrCurrency }}
                </div>

                @if (investorProfile()?.aum) {
                  <div class="text-muted mb-1">Assets Under Management:</div>
                  <div class="fw-bold text-navy mb-2">{{ investorProfile()?.aum | inrCurrency }}</div>
                }

                <div class="text-muted mb-1">Deployment Readiness:</div>
                <div class="badge bg-success text-white small">Actively Reviewing Deals</div>
              </div>
              <p class="text-slate small mb-0">
                Our automated recommendation engine uses these criteria to match verified Indian founders in real-time.
              </p>
            </div>
          </div>
        </div>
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

    .cursor-pointer { cursor: pointer; }
    .transition-all { transition: all 0.2s ease-in-out; }
    .interest-header-icon {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      background: rgba(197, 138, 40, 0.14);
      color: var(--color-gold);
      border: 1px solid rgba(197, 138, 40, 0.28);
    }
    .interest-header-icon-sm {
      width: 34px;
      height: 34px;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: rgba(16, 185, 129, 0.12);
      color: #10B981;
      border: 1px solid rgba(16, 185, 129, 0.28);
    }

    .sector-card {
      background-color: var(--color-card-bg);
      border-color: var(--border-color) !important;
      color: var(--color-text-primary);
    }
    .sector-card .sector-label {
      color: var(--color-text-primary);
    }
    .sector-card .sector-icon {
      color: var(--color-text-muted);
    }
    .sector-card:hover {
      border-color: var(--color-accent-gold) !important;
      background-color: var(--color-card-elevated);
    }
    .sector-card:hover .sector-label {
      color: var(--color-accent-gold);
    }

    .sector-selected {
      background-color: rgba(233, 184, 95, 0.16) !important;
      border-color: var(--color-accent-gold) !important;
    }
    .sector-selected .sector-label {
      color: var(--color-accent-gold) !important;
      font-weight: 700;
    }
    .sector-selected .sector-icon {
      color: var(--color-accent-gold) !important;
    }

    .btn-stage-unselected {
      background-color: var(--color-card-bg);
      color: var(--color-text-primary);
      border-color: var(--border-color) !important;
    }
    .btn-stage-unselected:hover {
      background-color: var(--color-card-elevated);
      color: var(--color-accent-gold);
      border-color: var(--color-accent-gold) !important;
    }
  `]
})
export class InvestorInterestsComponent implements OnInit {
  @Input() embedded = false;
  @Output() preferencesUpdated = new EventEmitter<any>();

  private http = inject(HttpClient);
  private cdr = inject(ChangeDetectorRef);

  sectors = [
    'FinTech', 'Enterprise SaaS', 'HealthTech', 'AgriTech',
    'AI / ML', 'CleanTech & EV', 'ConsumerTech', 'DeepTech',
    'Logistics & Supply Chain', 'EdTech', 'SpaceTech', 'BioTech'
  ];

  stages = [
    { id: 'PRE_SEED', label: 'Pre-Seed (₹25L – ₹1Cr)' },
    { id: 'SEED', label: 'Seed (₹1Cr – ₹5Cr)' },
    { id: 'PRE_SERIES_A', label: 'Pre-Series A (₹5Cr – ₹15Cr)' },
    { id: 'SERIES_A', label: 'Series A (₹15Cr – ₹50Cr)' },
    { id: 'SERIES_B', label: 'Series B+ (₹50Cr+)' }
  ];

  investorProfile = signal<any>(null);
  selectedSectors: string[] = [];
  selectedStages: string[] = [];
  ticketMin = 2500000; // ₹25 Lakhs
  ticketMax = 50000000; // ₹5 Crores
  thesisBio = '';

  isLoading = signal(true);
  isSaving = signal(false);
  isSaved = signal(false);
  saveError = signal<string | null>(null);
  rangeError = signal<string | null>(null);

  availableSectors(): string[] {
    return Array.from(new Set([...this.sectors, ...this.selectedSectors]));
  }

  ngOnInit(): void {
    this.http.get<any>(`${environment.apiUrl}/investor/profile`).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.investorProfile.set(res.data);
          if (res.data.investmentRangeMin) this.ticketMin = Number(res.data.investmentRangeMin);
          if (res.data.investmentRangeMax) this.ticketMax = Number(res.data.investmentRangeMax);
          if (res.data.bio) this.thesisBio = res.data.bio;
          if (res.data.targetIndustries) {
            this.selectedSectors = res.data.targetIndustries
              .split(',')
              .map((s: string) => this.normalizeSector(s))
              .filter(Boolean);
          }
          if (res.data.preferredStages) {
            this.selectedStages = res.data.preferredStages
              .split(',')
              .map((s: string) => this.normalizeStage(s))
              .filter(Boolean);
          }
        }
        this.isLoading.set(false);
        this.cdr.markForCheck();
      },
      error: () => {
        this.isLoading.set(false);
        this.cdr.markForCheck();
      }
    });
  }

  formatStageLabel(stgId: string): string {
    const found = this.stages.find(s => s.id === stgId);
    if (found) return found.label.split(' (')[0];
    return stgId.replace(/_/g, ' ');
  }

  private normalizeSector(sec: string): string {
    const raw = (sec || '').trim();
    const lower = raw.toLowerCase();
    if (lower === 'b2b saas' || lower === 'enterprise saas' || lower.includes('saas')) return 'Enterprise SaaS';
    if (lower === 'ai & deeptech' || lower === 'ai & ml' || lower === 'ai / ml' || lower === 'ai') return 'AI / ML';
    if (lower === 'cleantech & ev' || lower.includes('cleantech') || lower.includes('ev')) return 'CleanTech & EV';
    if (lower === 'fintech' || lower.includes('fintech')) return 'FinTech';
    if (lower === 'healthtech' || lower.includes('health')) return 'HealthTech';
    if (lower === 'agritech' || lower.includes('agri')) return 'AgriTech';
    if (lower === 'consumertech' || lower.includes('consumer')) return 'ConsumerTech';
    if (lower === 'deeptech') return 'DeepTech';
    if (lower.includes('logistics')) return 'Logistics & Supply Chain';
    if (lower.includes('edtech') || lower.includes('education')) return 'EdTech';
    if (lower.includes('space')) return 'SpaceTech';
    if (lower.includes('bio')) return 'BioTech';
    return raw;
  }

  private normalizeStage(stg: string): string {
    const raw = (stg || '').trim().toUpperCase();
    if (raw.includes('PRE_SEED') || raw.includes('PRE-SEED') || raw.includes('PRE SEED')) return 'PRE_SEED';
    if (raw.includes('PRE_SERIES_A') || raw.includes('PRE-SERIES A') || raw.includes('PRE SERIES A')) return 'PRE_SERIES_A';
    if (raw.includes('SERIES_A') || raw.includes('SERIES A')) return 'SERIES_A';
    if (raw.includes('SERIES_B') || raw.includes('SERIES B')) return 'SERIES_B';
    if (raw.includes('SEED')) return 'SEED';
    return raw.replace(/[^A-Z0-9]/g, '_');
  }

  isSectorSelected(sec: string): boolean {
    const target = this.normalizeSector(sec);
    return this.selectedSectors.some(s => this.normalizeSector(s) === target);
  }

  isStageSelected(stgId: string): boolean {
    const target = this.normalizeStage(stgId);
    return this.selectedStages.some(s => this.normalizeStage(s) === target);
  }

  toggleSector(sec: string): void {
    const target = this.normalizeSector(sec);
    const idx = this.selectedSectors.findIndex(s => this.normalizeSector(s) === target);
    if (idx >= 0) {
      this.selectedSectors.splice(idx, 1);
    } else {
      this.selectedSectors.push(target);
    }
    this.cdr.markForCheck();
  }

  toggleStage(stgId: string): void {
    const target = this.normalizeStage(stgId);
    const idx = this.selectedStages.findIndex(s => this.normalizeStage(s) === target);
    if (idx >= 0) {
      this.selectedStages.splice(idx, 1);
    } else {
      this.selectedStages.push(target);
    }
    this.cdr.markForCheck();
  }

  validateRange(): boolean {
    if (this.ticketMin < 0 || this.ticketMax < 0) {
      this.rangeError.set('Check size amounts cannot be negative.');
      return false;
    }
    if (this.ticketMin > this.ticketMax) {
      this.rangeError.set('Minimum check size cannot exceed maximum check size.');
      return false;
    }
    this.rangeError.set(null);
    return true;
  }

  savePreferences(): void {
    this.saveError.set(null);
    if (!this.validateRange()) {
      this.saveError.set(this.rangeError());
      return;
    }

    this.isSaving.set(true);
    const payload: any = {
      investmentRangeMin: this.ticketMin,
      investmentRangeMax: this.ticketMax,
      targetIndustries: this.selectedSectors.join(','),
      preferredStages: this.selectedStages.join(',')
    };
    if (this.thesisBio.trim()) {
      payload.bio = this.thesisBio.trim();
    } else {
      payload.bio = '';
    }

    this.http.put<any>(`${environment.apiUrl}/investor/profile`, payload).subscribe({
      next: (res) => {
        this.isSaving.set(false);
        if (res?.data) {
          this.investorProfile.set(res.data);
          this.preferencesUpdated.emit(res.data);
        }
        this.isSaved.set(true);
        this.cdr.markForCheck();
        setTimeout(() => {
          this.isSaved.set(false);
          this.cdr.markForCheck();
        }, 3000);
      },
      error: (err) => {
        this.isSaving.set(false);
        this.saveError.set(err.error?.message || 'Unable to save investment preferences. Please try again.');
        this.cdr.markForCheck();
      }
    });
  }
}
