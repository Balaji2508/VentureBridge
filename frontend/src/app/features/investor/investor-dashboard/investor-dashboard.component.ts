import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { StartupService } from '../../../core/services/startup.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { PitchRequestService } from '../../../core/services/pitch-request.service';
import { Startup } from '../../../core/models/startup.models';
import { Appointment } from '../../../core/models/appointment.models';
import { PitchRequest } from '../../../core/models/pitch-request.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-investor-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, InrCurrencyPipe, IstDatePipe, StatusBadgeComponent],
  template: `
    <div class="investor-workspace">
      <!-- Institutional Deal Desk Header -->
      <div class="vb-page-header">
        <div>
          <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
            <span class="vb-eyebrow mb-0">Institutional Investor Desk</span>
            @if (investorProfile()?.firmName) {
              <span class="badge bg-light text-navy border rounded-pill px-2 py-0" style="font-size: 0.7rem;">
                {{ investorProfile()?.firmName }}
              </span>
            }
          </div>
          <h1 class="vb-page-title">Welcome back, {{ authService.currentUser()?.fullName }}</h1>
          <p class="vb-page-subtitle">
            Source MCA-verified startups, evaluate capital allocation mandates, and manage confidential pitch rooms
          </p>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <a routerLink="/investor/portfolio" [queryParams]="{ tab: 'interests' }" class="btn btn-outline-navy btn-sm">
            Investment Mandate
          </a>
          <a routerLink="/investor/portfolio" class="btn btn-outline-navy btn-sm">
            Portfolio
          </a>
          <a routerLink="/investor/explore" class="btn btn-gold btn-sm">
            Explore Startups
          </a>
        </div>
      </div>

      <!-- Error State -->
      @if (errorMessage()) {
        <div class="alert alert-danger border rounded-3 p-3 mb-4 d-flex justify-content-between align-items-center small">
          <span>{{ errorMessage() }}</span>
          <button type="button" class="btn btn-sm btn-outline-danger" (click)="loadData()">Retry</button>
        </div>
      }

      @if (isLoading()) {
        <div class="row g-3 mb-4">
          @for (n of [1, 2, 3, 4]; track n) {
            <div class="col-md-6 col-xl-3">
              <div class="vb-surface p-3" style="height: 108px;">
                <div class="vb-skeleton mb-2" style="width: 55%; height: 14px;"></div>
                <div class="vb-skeleton mb-2" style="width: 40%; height: 26px;"></div>
                <div class="vb-skeleton" style="width: 65%; height: 12px;"></div>
              </div>
            </div>
          }
        </div>
      } @else {
        <!-- 4 Executive Investor KPI Cards -->
        <div class="row g-3 mb-4">
          <div class="col-md-6 col-xl-3">
            <div class="vb-surface vb-dash-card-hover p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-muted small fw-medium d-block">Verified Deal Flow</span>
                <h3 class="fw-bold text-navy mb-1 mt-1 tabular-nums">{{ verifiedDeals().length }}</h3>
                <span class="small text-success fw-medium">100% MCA Screened</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-emerald">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="m9 12 2 2 4-4"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface vb-dash-card-hover p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-muted small fw-medium d-block">Saved Watchlist</span>
                <h3 class="fw-bold text-gold mb-1 mt-1 tabular-nums">{{ savedStartups().length }}</h3>
                <span class="small text-muted tabular-nums">Shortlisted: {{ watchlistRaiseTotal() | inrCurrency }}</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-gold">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface vb-dash-card-hover p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-muted small fw-medium d-block">Scheduled Meetings</span>
                <h3 class="fw-bold text-navy mb-1 mt-1 tabular-nums">{{ appointments().length }}</h3>
                <span class="small text-primary fw-medium tabular-nums">{{ confirmedAppointmentsCount() }} Confirmed Sessions</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-sapphire">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="4" width="18" height="18" rx="2" ry="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface vb-dash-card-hover p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-muted small fw-medium d-block">Fund Ticket Range</span>
                <h3 class="fw-bold text-navy mb-1 mt-1 fs-5 tabular-nums">{{ (investorProfile()?.investmentRangeMax || 50000000) | inrCurrency }}</h3>
                <span class="small text-muted tabular-nums">AUM: {{ (investorProfile()?.aum || 450000000) | inrCurrency }}</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-navy">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M21.21 15.89A10 10 0 1 1 8 2.83"/>
                  <path d="M22 12A10 10 0 0 0 12 2v10z"/>
                </svg>
              </div>
            </div>
          </div>
        </div>

        <!-- Two-Column Institutional Deal Workspace -->
        <div class="row g-4">
          <!-- Left Deal Flow Column (8 cols) -->
          <div class="col-lg-8 d-flex flex-column gap-4">
            <div class="vb-surface p-4">
              <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3 pb-2 border-bottom">
                <div>
                  <h5 class="fw-semibold text-navy mb-0">Verified Investment Opportunities</h5>
                  <span class="text-slate small">MCA-verified startups currently raising across Indian tech hubs</span>
                </div>
                <a routerLink="/investor/explore" [queryParams]="{ verified: 'true' }" class="btn btn-outline-navy btn-sm">
                  All Verified Deals →
                </a>
              </div>

              @if (verifiedDeals().length === 0) {
                <div class="vb-empty-state p-5 text-center">
                  <p class="text-slate small mb-2">No verified investment opportunities currently available.</p>
                  <a routerLink="/investor/explore" class="btn btn-gold btn-sm rounded-pill px-4">Explore All Startups</a>
                </div>
              } @else {
                <div class="row g-3">
                  @for (deal of verifiedDeals().slice(0, 4); track deal.id) {
                    <div class="col-md-6">
                      <div class="vb-subtle-card rounded-4 p-3 h-100 d-flex flex-column justify-content-between">
                        <div>
                          <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                            <span class="badge vb-elevated-card text-navy border rounded-pill px-2 py-1 small">{{ deal.industry }}</span>
                            <app-status-badge status="VERIFIED" label="MCA Verified"></app-status-badge>
                          </div>
                          <h5 class="font-serif fw-bold text-navy mb-1">{{ deal.name }}</h5>
                          <div class="text-muted small mb-2">{{ deal.city || 'India' }} • {{ deal.fundingStage || 'Seed' }}</div>
                          <p class="text-slate small mb-3">{{ deal.shortDescription }}</p>

                          <div class="vb-elevated-card border rounded-3 p-2 px-3 small mb-3">
                            <div class="d-flex justify-content-between mb-1">
                              <span class="text-muted">Target Round:</span>
                              <strong class="text-gold">{{ deal.fundingAmountRequired | inrCurrency }}</strong>
                            </div>
                            <div class="d-flex justify-content-between">
                              <span class="text-muted">Pre-Money Valuation:</span>
                              <strong class="text-navy">{{ deal.valuation | inrCurrency }}</strong>
                            </div>
                          </div>
                        </div>

                        <div class="d-flex gap-2 border-top pt-3">
                          <button
                            type="button"
                            class="btn btn-sm rounded-pill px-3"
                            [ngClass]="isSaved(deal.id) ? 'btn-gold' : 'btn-outline-navy'"
                            (click)="toggleSave(deal)">
                            {{ isSaved(deal.id) ? '★ Saved' : '☆ Save' }}
                          </button>
                          <button
                            type="button"
                            class="btn btn-gold btn-sm rounded-pill flex-grow-1"
                            (click)="openPitchModal(deal)">
                            Request Meeting
                          </button>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Interactive Deal Activity Desk (Scheduled Meetings / Watchlist) -->
            <div class="vb-dash-card p-4">
              <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3 pb-2 border-bottom">
                <div class="btn-group rounded-pill p-1 bg-light border">
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill px-3 fw-semibold"
                    [ngClass]="activeTab() === 'meetings' ? 'btn-navy' : 'btn-light border-0 text-slate'"
                    (click)="activeTab.set('meetings')">
                    Founder Meetings ({{ appointments().length }})
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill px-3 fw-semibold"
                    [ngClass]="activeTab() === 'watchlist' ? 'btn-navy' : 'btn-light border-0 text-slate'"
                    (click)="activeTab.set('watchlist')">
                    Saved Watchlist ({{ savedStartups().length }})
                  </button>
                </div>

                <input
                  type="text"
                  class="form-control form-control-sm rounded-pill px-3"
                  style="max-width: 210px;"
                  placeholder="Search startup..."
                  [(ngModel)]="dealSearch" />
              </div>

              <!-- Scheduled Meetings Tab -->
              @if (activeTab() === 'meetings') {
                @if (appointments().length === 0) {
                  <div class="vb-empty-state p-4 text-center">
                    <p class="text-slate small mb-2">No founder meetings scheduled yet.</p>
                    <a routerLink="/investor/meetings" class="btn btn-outline-navy btn-sm rounded-pill px-3">View Meetings</a>
                  </div>
                } @else {
                  <div class="table-responsive">
                    <table class="table table-hover align-middle vb-table mb-0 small">
                      <thead>
                        <tr>
                          <th>Founder / Startup</th>
                          <th>Schedule (IST)</th>
                          <th>Meeting Type</th>
                          <th>Status</th>
                          <th class="text-end">Link</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (apt of appointments(); track apt.id) {
                          <tr>
                            <td>
                              <div class="fw-bold text-navy">{{ apt.recipientName }}</div>
                              <div class="text-muted" style="font-size: 0.72rem;">{{ apt.startupName }}</div>
                            </td>
                            <td class="text-slate">{{ apt.scheduledTime | istDate:'datetime' }}</td>
                            <td><span class="badge bg-light text-navy border">{{ apt.meetingType }}</span></td>
                            <td><app-status-badge [status]="apt.status"></app-status-badge></td>
                            <td class="text-end">
                              @if (apt.meetingLink) {
                                <a [href]="apt.meetingLink" target="_blank" class="btn btn-outline-navy btn-sm rounded-pill px-3 py-1">
                                  Join Meet ↗
                                </a>
                              } @else {
                                <span class="text-muted">Pending Link</span>
                              }
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              }

              <!-- Saved Watchlist Tab -->
              @if (activeTab() === 'watchlist') {
                @if (savedStartups().length === 0) {
                  <div class="vb-empty-state p-4 text-center">
                    <p class="text-slate small mb-2">Your watchlist is empty. Click ☆ Save on any venture above to track it.</p>
                  </div>
                } @else {
                  <div class="table-responsive">
                    <table class="table table-hover align-middle vb-table mb-0 small">
                      <thead>
                        <tr>
                          <th>Startup</th>
                          <th>Sector</th>
                          <th>Target Raise</th>
                          <th>Stage</th>
                          <th class="text-end">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (s of savedStartups(); track s.id) {
                          <tr>
                            <td class="fw-bold text-navy">{{ s.name }}</td>
                            <td class="text-slate">{{ s.industry }}</td>
                            <td class="fw-bold text-gold">{{ s.fundingAmountRequired | inrCurrency }}</td>
                            <td><span class="badge bg-light text-navy border">{{ s.fundingStage }}</span></td>
                            <td class="text-end">
                              <button type="button" class="btn btn-gold btn-sm rounded-pill px-3 py-1" (click)="openPitchModal(s)">
                                Pitch
                              </button>
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              }
            </div>
          </div>

          <!-- Right Column: Mandate, Sector Breakdown, Portfolio (4 cols) -->
          <div class="col-lg-4 d-flex flex-column gap-4">
            <!-- Investment Mandate & Sector Pipeline Visual -->
            <div class="vb-surface p-4">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h5 class="font-serif fw-bold text-navy mb-0">Mandate &amp; Sector Mix</h5>
                <a routerLink="/investor/portfolio" [queryParams]="{ tab: 'interests' }" class="small text-gold fw-semibold text-decoration-none">Edit →</a>
              </div>

              <div class="p-3 rounded-3 mb-3 small vb-subtle-card">
                <div class="text-muted mb-1">Active Target Sectors:</div>
                <div class="d-flex flex-wrap gap-1 mb-2">
                  @for (sec of targetSectorTags(); track sec) {
                    <span class="badge bg-subtle text-navy border rounded-pill px-2 py-1">{{ sec }}</span>
                  } @empty {
                    <span class="text-slate small">No sectors selected yet</span>
                  }
                </div>
                <div class="text-muted mb-1">Check Size Range:</div>
                <div class="fw-bold text-navy font-mono">
                  {{ (investorProfile()?.investmentRangeMin || 2500000) | inrCurrency }} – {{ (investorProfile()?.investmentRangeMax || 50000000) | inrCurrency }}
                </div>
              </div>

              <div class="small">
                <div class="text-navy fw-semibold mb-2">Verified Pipeline by Sector</div>
                @for (sec of pipelineBySector(); track sec.name) {
                  <div class="mb-2">
                    <div class="d-flex justify-content-between text-slate mb-1">
                      <span>{{ sec.name }}</span>
                      <span class="fw-bold text-navy font-mono">{{ sec.count }} Deals</span>
                    </div>
                    <div class="progress rounded-pill" style="height: 6px; background: var(--vb-bg-subtle);">
                      <div class="progress-bar rounded-pill" style="background: #10B981;" [style.width.%]="sec.percent"></div>
                    </div>
                  </div>
                }
              </div>
            </div>

            <!-- Portfolio & Communications Card -->
            <div class="vb-surface vb-subtle-card p-4">
              <h5 class="font-serif fw-bold text-navy mb-2">Portfolio & Diligence</h5>
              <p class="text-slate small mb-3">
                Monitor holding valuations, unrealized MOIC, and active MCA compliance filings across investments.
              </p>
              <div class="d-grid gap-2">
                <a routerLink="/investor/portfolio" class="btn btn-gold btn-sm rounded-pill">
                  Open Investment Portfolio →
                </a>
                <a routerLink="/investor/meetings" class="btn btn-outline-navy btn-sm rounded-pill">
                  Scheduled Meetings
                </a>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Request Founder Meeting Modal -->
      @if (pitchTargetStartup) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 500px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="font-serif fw-bold text-navy mb-0">Request Meeting: {{ pitchTargetStartup.name }}</h5>
              <button type="button" class="btn-close" (click)="pitchTargetStartup = null"></button>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Preferred Meeting Date &amp; Time (IST)</label>
              <input type="datetime-local" class="form-control" [(ngModel)]="pitchDateTime" />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Indicative Ticket Size (INR)</label>
              <input type="text" class="form-control" [(ngModel)]="pitchTicketRange" placeholder="₹1 Crore - ₹5 Crores" />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Agenda &amp; Notes for Founder</label>
              <textarea rows="3" class="form-control" [(ngModel)]="pitchNotes" placeholder="Share your fund focus or diligence questions..."></textarea>
            </div>
            @if (pitchSuccess()) {
              <div class="alert alert-success small py-2 mb-3">✓ Meeting request sent to founder successfully!</div>
            }
            <div class="d-flex justify-content-end gap-2 pt-2 border-top">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="pitchTargetStartup = null">Cancel</button>
              <button type="button" class="btn btn-gold py-2 px-4" (click)="submitPitchRequest()" [disabled]="isSubmittingPitch()">
                {{ isSubmittingPitch() ? 'Submitting...' : 'Request Meeting' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class InvestorDashboardComponent implements OnInit {
  authService = inject(AuthService);
  private http = inject(HttpClient);
  private startupService = inject(StartupService);
  private appointmentService = inject(AppointmentService);
  private pitchRequestService = inject(PitchRequestService);

  investorProfile = signal<any>(null);
  allStartups = signal<Startup[]>([]);
  savedStartups = signal<Startup[]>([]);
  pitchRequests = signal<PitchRequest[]>([]);
  appointments = signal<Appointment[]>([]);

  isLoading = signal<boolean>(true);
  errorMessage = signal<string | null>(null);
  activeTab = signal<'meetings' | 'watchlist'>('meetings');
  dealSearch = '';

  pitchTargetStartup: Startup | null = null;
  pitchDateTime = '';
  pitchTicketRange = '₹1 Crore - ₹5 Crores';
  pitchNotes = '';
  isSubmittingPitch = signal(false);
  pitchSuccess = signal(false);

  verifiedDeals = computed(() =>
    this.allStartups().filter(s => s.isVerified || s.verificationStatus === 'VERIFIED')
  );

  watchlistRaiseTotal = computed(() =>
    this.savedStartups().reduce((sum, s) => sum + Number(s.fundingAmountRequired || 0), 0)
  );

  confirmedAppointmentsCount = computed(() =>
    this.appointments().filter(a => a.status === 'CONFIRMED' || a.status === 'ACCEPTED').length
  );

  acceptedPitchCount = computed(() =>
    this.pitchRequests().filter(p => p.status === 'ACCEPTED' || p.status === 'COMPLETED').length
  );

  targetSectorTags = computed(() => {
    const raw = this.investorProfile()?.targetIndustries || '';
    return raw.split(',').map((s: string) => s.trim()).filter(Boolean);
  });

  pipelineBySector = computed(() => {
    const deals = this.verifiedDeals();
    if (!deals.length) return [];
    const map = new Map<string, number>();
    for (const d of deals) {
      const key = d.industry || 'Tech';
      map.set(key, (map.get(key) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({
      name,
      count,
      percent: Math.round((count / deals.length) * 100)
    }));
  });

  filteredPitchRequests = computed(() => {
    const q = this.dealSearch.trim().toLowerCase();
    return this.pitchRequests().filter(p =>
      !q || p.startupName.toLowerCase().includes(q) || p.founderName.toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      profile: this.http.get<any>(`${environment.apiUrl}/investor/profile`).pipe(catchError(() => of(null))),
      publicStartups: this.startupService.getPublicStartups(undefined, undefined, undefined, 0, 50).pipe(catchError(() => of(null))),
      saved: this.startupService.getSavedStartups().pipe(catchError(() => of(null))),
      pitches: this.pitchRequestService.getInvestorPitchRequests().pipe(catchError(() => of(null))),
      appointments: this.appointmentService.getMyAppointments().pipe(catchError(() => of(null)))
    }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.profile?.success && res.profile.data) this.investorProfile.set(res.profile.data);
        if (res.publicStartups?.success && res.publicStartups.data) {
          this.allStartups.set(res.publicStartups.data.content || []);
        }
        if (res.saved?.success && res.saved.data) this.savedStartups.set(res.saved.data);
        if (res.pitches?.success && res.pitches.data) this.pitchRequests.set(res.pitches.data);
        if (res.appointments?.success && res.appointments.data) this.appointments.set(res.appointments.data);
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set('Failed to load investor workspace data.');
      }
    });
  }

  isSaved(startupId: number): boolean {
    return this.savedStartups().some(s => s.id === startupId);
  }

  toggleSave(startup: Startup): void {
    if (this.isSaved(startup.id)) {
      this.savedStartups.update(list => list.filter(s => s.id !== startup.id));
      this.startupService.unsaveStartup(startup.id).subscribe();
    } else {
      this.savedStartups.update(list => [startup, ...list]);
      this.startupService.saveStartup(startup.id).subscribe();
    }
  }

  openPitchModal(startup: Startup): void {
    this.pitchTargetStartup = startup;
    this.pitchSuccess.set(false);
    const tomorrow = new Date(Date.now() + 86400000);
    tomorrow.setHours(15, 0, 0, 0);
    this.pitchDateTime = tomorrow.toISOString().slice(0, 16);
    this.pitchNotes = '';
  }

  submitPitchRequest(): void {
    if (!this.pitchTargetStartup) return;
    this.isSubmittingPitch.set(true);
    const isoTime = this.pitchDateTime
      ? (this.pitchDateTime.length === 16 ? `${this.pitchDateTime}:00` : this.pitchDateTime)
      : undefined;

    this.appointmentService.createAppointment({
      hostUserId: this.pitchTargetStartup.founderId,
      recipientId: this.pitchTargetStartup.founderId,
      startupId: this.pitchTargetStartup.id,
      title: `Investor Meeting — ${this.pitchTargetStartup.name}`,
      startTime: isoTime,
      scheduledTime: isoTime,
      durationMinutes: 45,
      appointmentType: 'PITCH_MEETING',
      meetingType: 'PITCH_MEETING',
      notes: `${this.pitchTicketRange ? 'Ticket: ' + this.pitchTicketRange + ' — ' : ''}${this.pitchNotes || 'Requesting founder meeting from Investor Dashboard.'}`
    }).subscribe({
      next: () => {
        this.isSubmittingPitch.set(false);
        this.pitchSuccess.set(true);
        this.loadData();
        setTimeout(() => (this.pitchTargetStartup = null), 1200);
      },
      error: () => {
        this.isSubmittingPitch.set(false);
      }
    });
  }
}
