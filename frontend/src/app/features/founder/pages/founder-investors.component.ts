import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AppointmentService } from '../../../core/services/appointment.service';
import { StartupService } from '../../../core/services/startup.service';
import { Startup } from '../../../core/models/startup.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-founder-investors',
  standalone: true,
  imports: [CommonModule, FormsModule, InrCurrencyPipe],
  template: `
    <div class="founder-investors-page">
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Capital Network</div>
          <h1 class="vb-page-title">Investor Discovery</h1>
          <p class="vb-page-subtitle">Connect with active Indian angel syndicates, family offices, and institutional VCs</p>
        </div>
      </div>

      <!-- Filter Controls -->
      <div class="vb-surface p-3 mb-4">
        <div class="row g-3">
          <div class="col-md-4">
            <label class="form-label">Target Sector</label>
            <select class="form-select form-select-sm" [(ngModel)]="selectedSector" (change)="loadInvestors()">
              <option value="">All Sectors</option>
              <option value="AI & DeepTech">AI &amp; DeepTech</option>
              <option value="FinTech">FinTech</option>
              <option value="B2B SaaS">B2B SaaS</option>
            </select>
          </div>
          <div class="col-md-4">
            <label class="form-label">City Hub</label>
            <select class="form-select form-select-sm" [(ngModel)]="selectedCity" (change)="loadInvestors()">
              <option value="">All Hubs</option>
              <option value="Bengaluru">Bengaluru</option>
              <option value="Mumbai">Mumbai</option>
              <option value="Delhi">Delhi NCR</option>
            </select>
          </div>
          <div class="col-md-4">
            <label class="form-label">Firm Search</label>
            <input type="text" class="form-control form-control-sm" placeholder="Search by name or firm..." [(ngModel)]="searchQuery" (input)="loadInvestors()" />
          </div>
        </div>
      </div>

      <!-- Investors Grid -->
      @if (isLoading()) {
        <div class="row g-4">
          @for (n of [1, 2, 3]; track n) {
            <div class="col-md-6 col-lg-4">
              <div class="vb-surface p-4" style="height: 240px;">
                <div class="vb-skeleton mb-3" style="width: 45%; height: 18px;"></div>
                <div class="vb-skeleton mb-2" style="width: 75%; height: 22px;"></div>
                <div class="vb-skeleton" style="width: 100%; height: 80px;"></div>
              </div>
            </div>
          }
        </div>
      } @else if (investors().length === 0) {
        <div class="vb-empty-state my-3">
          <h5 class="fw-semibold text-navy mb-1">No Investors Match Criteria</h5>
          <p class="text-slate small mb-0">Try selecting another sector or city hub.</p>
        </div>
      } @else {
        <div class="row g-4">
          @for (inv of investors(); track inv.id) {
            <div class="col-md-6 col-lg-4">
              <div class="vb-surface vb-dash-card-hover h-100 p-4 d-flex flex-column justify-content-between">
                <div>
                  <div class="d-flex justify-content-between align-items-center mb-3">
                    <span class="badge bg-light text-navy border d-inline-flex align-items-center gap-1" style="font-size: 0.72rem;">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                      <span>{{ inv.city || 'India' }}</span>
                    </span>
                    <span class="status-badge status-verified">Accredited</span>
                  </div>

                  <h5 class="fw-bold text-navy mb-1">{{ inv.firmName || inv.user?.fullName || 'Venture Capitalist' }}</h5>
                  <p class="text-slate small mb-3">{{ inv.bio || 'Active investor in Indian seed and pre-series startups.' }}</p>

                  <div class="vb-subtle-card border p-3 rounded-3 mb-3 small">
                    <div class="d-flex justify-content-between mb-1">
                      <span class="text-muted">Check Size</span>
                      <strong class="text-navy tabular-nums">{{ inv.investmentRangeMin | inrCurrency:true }} - {{ inv.investmentRangeMax | inrCurrency:true }}</strong>
                    </div>
                    <div class="d-flex justify-content-between mb-1">
                      <span class="text-muted">Stages</span>
                      <span class="text-navy fw-medium">{{ inv.preferredStages || 'Seed, Series A' }}</span>
                    </div>
                    @if (inv.aum) {
                      <div class="d-flex justify-content-between">
                        <span class="text-muted">Fund AUM</span>
                        <span class="fw-semibold text-navy tabular-nums">{{ inv.aum | inrCurrency:true }}</span>
                      </div>
                    }
                  </div>
                </div>

                <div class="pt-2 border-top">
                  <button class="btn btn-gold btn-sm w-100 rounded-pill" (click)="openPitchModal(inv)">
                    Request Pitch Session
                  </button>
                </div>
              </div>
            </div>
          }
        </div>
      }

      <!-- Request Pitch Modal -->
      @if (selectedInvestorForPitch) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <div>
                <h5 class="fw-bold text-navy mb-0">Request Pitch Session</h5>
                <span class="text-slate small">With {{ selectedInvestorForPitch.firmName || 'Investor' }}</span>
              </div>
              <button class="btn-close" (click)="selectedInvestorForPitch = null"></button>
            </div>

            @if (pitchSent) {
              <div class="alert alert-success py-2 px-3 small rounded-3 mb-3">
                ✓ Pitch meeting requested! The investor will review your deck and confirm time.
              </div>
            }

            <form (ngSubmit)="sendPitchRequest()">
              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy">Select Startup to Pitch *</label>
                <select class="form-select" [(ngModel)]="pitchStartupId" name="pitchStartupId" required>
                  @for (st of startups(); track st.id) {
                    <option [value]="st.id">{{ st.name }} ({{ st.fundingStage }})</option>
                  }
                </select>
              </div>

              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy">Preferred Date & Time (IST) *</label>
                <input type="datetime-local" class="form-control" [(ngModel)]="pitchDateTime" name="pitchDateTime" required />
              </div>

              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy">Pitch Notes & Executive Summary</label>
                <textarea class="form-control" rows="3" placeholder="Highlight ARR growth, CAC/LTV, and funding target..." [(ngModel)]="pitchNotes" name="pitchNotes"></textarea>
              </div>

              <div class="d-flex justify-content-end gap-2">
                <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="selectedInvestorForPitch = null">Cancel</button>
                <button type="submit" class="btn btn-gold py-2 px-4" [disabled]="!pitchDateTime">Submit Pitch</button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `
})
export class FounderInvestorsComponent implements OnInit {
  private http = inject(HttpClient);
  private appointmentService = inject(AppointmentService);
  private startupService = inject(StartupService);

  investors = signal<any[]>([]);
  startups = signal<Startup[]>([]);
  isLoading = signal(true);

  selectedSector = '';
  selectedCity = '';
  searchQuery = '';

  selectedInvestorForPitch: any = null;
  pitchStartupId: number | null = null;
  pitchDateTime = '';
  pitchNotes = '';
  pitchSent = false;

  ngOnInit(): void {
    this.loadInvestors();
    this.startupService.getMyStartups().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.startups.set(res.data);
          if (res.data.length > 0) this.pitchStartupId = res.data[0].id;
        }
      }
    });
  }

  loadInvestors(): void {
    this.isLoading.set(true);
    let params = new HttpParams();
    if (this.selectedSector) params = params.set('industry', this.selectedSector);
    if (this.selectedCity) params = params.set('city', this.selectedCity);
    if (this.searchQuery) params = params.set('search', this.searchQuery);

    this.http.get<any>(`${environment.apiUrl}/founder/investors`, { params }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          this.investors.set(res.data.content || []);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  openPitchModal(inv: any): void {
    this.selectedInvestorForPitch = inv;
    this.pitchSent = false;
  }

  sendPitchRequest(): void {
    if (!this.selectedInvestorForPitch || !this.pitchDateTime) return;

    this.appointmentService.createAppointment({
      recipientId: this.selectedInvestorForPitch.user?.id || this.selectedInvestorForPitch.id,
      startupId: this.pitchStartupId || undefined,
      scheduledTime: this.pitchDateTime,
      meetingType: 'PITCH_MEETING',
      notes: this.pitchNotes
    }).subscribe({
      next: () => {
        this.pitchSent = true;
        setTimeout(() => this.selectedInvestorForPitch = null, 1500);
      },
      error: (err) => alert(err.error?.message || 'Failed to submit pitch')
    });
  }
}
