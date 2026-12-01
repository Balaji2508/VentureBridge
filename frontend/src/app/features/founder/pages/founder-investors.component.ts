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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Investor Discovery</h3>
          <p class="text-slate small mb-0">Connect with active Indian angel syndicates, family offices, and institutional VCs</p>
        </div>
      </div>

      <!-- Filter Controls -->
      <div class="card border-0 shadow-sm rounded-4 p-3 bg-white mb-4">
        <div class="row g-3">
          <div class="col-md-4">
            <label class="form-label small fw-semibold text-navy mb-1">Target Sector</label>
            <select class="form-select rounded-3" [(ngModel)]="selectedSector" (change)="loadInvestors()">
              <option value="">All Sectors</option>
              <option value="AI & DeepTech">AI & DeepTech</option>
              <option value="FinTech">FinTech</option>
              <option value="B2B SaaS">B2B SaaS</option>
            </select>
          </div>
          <div class="col-md-4">
            <label class="form-label small fw-semibold text-navy mb-1">City Hub</label>
            <select class="form-select rounded-3" [(ngModel)]="selectedCity" (change)="loadInvestors()">
              <option value="">All Hubs</option>
              <option value="Bengaluru">Bengaluru</option>
              <option value="Mumbai">Mumbai</option>
              <option value="Delhi">Delhi NCR</option>
            </select>
          </div>
          <div class="col-md-4">
            <label class="form-label small fw-semibold text-navy mb-1">Firm Search</label>
            <input type="text" class="form-control rounded-3" placeholder="Search by name..." [(ngModel)]="searchQuery" (input)="loadInvestors()" />
          </div>
        </div>
      </div>

      <!-- Investors Grid -->
      @if (isLoading()) {
        <div class="text-center py-5">
          <div class="spinner-border text-gold" role="status"></div>
          <p class="text-slate small mt-2">Loading investor network...</p>
        </div>
      } @else if (investors().length === 0) {
        <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white my-3">
          <p class="text-slate mb-0">No investors found matching criteria.</p>
        </div>
      } @else {
        <div class="row g-4">
          @for (inv of investors(); track inv.id) {
            <div class="col-md-6 col-lg-4">
              <div class="card h-100 border-0 rounded-4 shadow-sm p-4 bg-white d-flex flex-column justify-content-between">
                <div>
                  <div class="d-flex justify-content-between align-items-center mb-2">
                    <span class="badge bg-light text-navy border small">📍 {{ inv.city || 'India' }}</span>
                    <span class="badge bg-success-subtle text-success small">Accredited</span>
                  </div>

                  <h5 class="fw-bold text-navy mb-1">{{ inv.firmName || inv.user?.fullName || 'Venture Capitalist' }}</h5>
                  <p class="text-slate small mb-3">{{ inv.bio || 'Active investor in Indian seed and pre-series startups.' }}</p>

                  <div class="bg-light p-3 rounded-3 mb-3 small">
                    <div class="d-flex justify-content-between mb-1">
                      <span class="text-muted">Check Size:</span>
                      <strong class="text-navy">{{ inv.investmentRangeMin | inrCurrency:true }} - {{ inv.investmentRangeMax | inrCurrency:true }}</strong>
                    </div>
                    <div class="d-flex justify-content-between mb-1">
                      <span class="text-muted">Stages:</span>
                      <span>{{ inv.preferredStages || 'Seed, Series A' }}</span>
                    </div>
                    @if (inv.aum) {
                      <div class="d-flex justify-content-between">
                        <span class="text-muted">Fund AUM:</span>
                        <span class="fw-semibold text-navy">{{ inv.aum | inrCurrency:true }}</span>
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
