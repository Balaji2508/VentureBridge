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
      <div class="vb-dash-card vb-hero-banner-investor p-4 mb-4 position-relative overflow-hidden">
        <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
          <div>
            <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span class="badge rounded-pill px-3 py-1 fw-semibold" style="background: rgba(16,185,129,0.12); color: #10B981; border: 1px solid rgba(16,185,129,0.28); font-size: 0.74rem;">
                Institutional Investor Desk
              </span>
              @if (investorProfile()?.firmName) {
                <span class="badge vb-elevated-card text-navy border rounded-pill px-3 py-1 small">
                  🏛️ {{ investorProfile()?.firmName }}
                </span>
              }
            </div>
            <h2 class="font-serif fw-bold text-navy mb-1">Vanakam, {{ authService.currentUser()?.fullName }}</h2>
            <p class="text-slate small mb-0">
              Source MCA-verified startups, evaluate capital allocation mandates, and manage confidential pitch rooms
            </p>
          </div>

          <div class="d-flex flex-wrap gap-2">
            <a routerLink="/investor/portfolio" [queryParams]="{ tab: 'interests' }" class="btn btn-outline-navy btn-sm rounded-pill px-3 py-2">
              🎯 Investment Mandate
            </a>
            <a routerLink="/investor/portfolio" class="btn btn-outline-navy btn-sm rounded-pill px-3 py-2">
              📈 Portfolio
            </a>
            <a routerLink="/investor/explore" class="btn btn-gold btn-sm rounded-pill px-4 py-2">
              + Explore Startups
            </a>
          </div>
        </div>
      </div>

      <!-- Error State -->
      @if (errorMessage()) {
        <div class="alert alert-danger border-0 rounded-4 shadow-sm p-3 mb-4 d-flex justify-content-between align-items-center small">
          <span>{{ errorMessage() }}</span>
          <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-3" (click)="loadData()">Retry</button>
        </div>
      }

      @if (isLoading()) {
        <div class="vb-dash-card p-5 text-center mb-4">
          <div class="spinner-border text-gold" role="status"></div>
          <p class="text-slate small mt-3 mb-0">Synchronizing live deal flow and watchlist...</p>
        </div>
      } @else {
        <!-- 4 Executive Investor KPI Cards -->
        <div class="row g-3 mb-4">
          <div class="col-md-6 col-xl-3">
            <div class="vb-dash-card vb-dash-card-hover p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-slate small fw-semibold d-block">Verified Deal Flow</span>
                <h3 class="fw-bold text-navy mb-1 mt-1">{{ verifiedDeals().length }}</h3>
                <span class="small text-success fw-medium">100% MCA Screened Deals</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-emerald">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <circle cx="12" cy="12" r="10"/>
                  <path d="m9 12 2 2 4-4"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-dash-card vb-dash-card-hover p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-slate small fw-semibold d-block">Saved Watchlist</span>
                <h3 class="fw-bold text-gold mb-1 mt-1">{{ savedStartups().length }}</h3>
                <span class="small text-muted">Shortlisted: {{ watchlistRaiseTotal() | inrCurrency }}</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-gold">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v16z"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-dash-card vb-dash-card-hover p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-slate small fw-semibold d-block">Pitch Deck Requests</span>
                <h3 class="fw-bold text-navy mb-1 mt-1">{{ pitchRequests().length }}</h3>
                <span class="small text-primary fw-medium">{{ acceptedPitchCount() }} Approved / NDA Granted</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-sapphire">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/>
                  <path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-dash-card vb-dash-card-hover p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-slate small fw-semibold d-block">Fund Ticket Range</span>
                <h3 class="fw-bold text-navy mb-1 mt-1 fs-5">{{ (investorProfile()?.investmentRangeMax || 50000000) | inrCurrency }}</h3>
                <span class="small text-muted">AUM: {{ (investorProfile()?.aum || 450000000) | inrCurrency }}</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-navy">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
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
            <!-- Curated Verified Startups Raising Capital -->
            <div class="vb-dash-card p-4">
              <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3 pb-2 border-bottom">
                <div>
                  <h4 class="font-serif fw-bold text-navy mb-0">Verified Investment Opportunities</h4>
                  <span class="text-slate small">MCA-verified startups currently raising across Indian tech hubs</span>
                </div>
                <a routerLink="/investor/explore" [queryParams]="{ verified: 'true' }" class="btn btn-outline-navy btn-sm rounded-pill px-3">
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
                            Request Pitch Desk
                          </button>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Interactive Deal Activity Desk (Pitch Requests / Scheduled Meets / Watchlist) -->
            <div class="vb-dash-card p-4">
              <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3 pb-2 border-bottom">
                <div class="btn-group rounded-pill p-1 bg-light border">
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill px-3 fw-semibold"
                    [ngClass]="activeTab() === 'pitches' ? 'btn-navy' : 'btn-light border-0 text-slate'"
                    (click)="activeTab.set('pitches')">
                    Pitch Requests ({{ pitchRequests().length }})
                  </button>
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

              <!-- Pitch Requests Tab -->
              @if (activeTab() === 'pitches') {
                @if (filteredPitchRequests().length === 0) {
                  <div class="vb-empty-state p-4 text-center">
                    <p class="text-slate small mb-2">No pitch deck requests submitted yet.</p>
                    <a routerLink="/investor/explore" class="btn btn-outline-navy btn-sm rounded-pill px-3">Browse Deals</a>
                  </div>
                } @else {
                  <div class="table-responsive">
                    <table class="table table-hover align-middle vb-table mb-0 small">
                      <thead>
                        <tr>
                          <th>Startup</th>
                          <th>Founder</th>
                          <th>Ticket Mandate</th>
                          <th>Status</th>
                          <th class="text-end">Pitch Room</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (req of filteredPitchRequests(); track req.id) {
                          <tr>
                            <td class="fw-bold text-navy">{{ req.startupName }}</td>
                            <td class="text-slate">{{ req.founderName }}</td>
                            <td><span class="badge bg-light text-navy border font-monospace">{{ req.investmentRange || 'Custom' }}</span></td>
                            <td><app-status-badge [status]="req.status"></app-status-badge></td>
                            <td class="text-end">
                              @if (req.status === 'ACCEPTED' && req.meetingLink) {
                                <a [href]="req.meetingLink" target="_blank" class="btn btn-outline-success btn-sm rounded-pill px-3 py-1">
                                  Join Meet ↗
                                </a>
                              } @else {
                                <a routerLink="/investor/pitch-requests" class="small text-navy text-decoration-none fw-semibold">
                                  View →
                                </a>
                              }
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              }

              <!-- Scheduled Meetings Tab -->
              @if (activeTab() === 'meetings') {
                @if (appointments().length === 0) {
                  <div class="vb-empty-state p-4 text-center">
                    <p class="text-slate small mb-2">No founder meetings scheduled yet.</p>
                    <a routerLink="/investor/appointments" class="btn btn-outline-navy btn-sm rounded-pill px-3">Manage Schedule</a>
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
            <div class="vb-dash-card p-4">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h5 class="font-serif fw-bold text-navy mb-0">Mandate & Sector Mix</h5>
                <a routerLink="/investor/portfolio" [queryParams]="{ tab: 'interests' }" class="small text-gold fw-semibold text-decoration-none">Edit →</a>
              </div>

              <div class="p-3 rounded-3 mb-3 small vb-subtle-card">
                <div class="text-muted mb-1">Active Target Sectors:</div>
                <div class="d-flex flex-wrap gap-1 mb-2">
                  @for (sec of targetSectorTags(); track sec) {
                    <span class="badge vb-elevated-card text-navy border rounded-pill px-2 py-1">{{ sec }}</span>
                  } @empty {
                    <span class="text-slate small">No sectors selected yet</span>
                  }
                </div>
                <div class="text-muted mb-1">Check Size Range:</div>
                <div class="fw-bold text-navy">
                  {{ (investorProfile()?.investmentRangeMin || 2500000) | inrCurrency }} – {{ (investorProfile()?.investmentRangeMax || 50000000) | inrCurrency }}
                </div>
              </div>

              <div class="small">
                <div class="text-navy fw-semibold mb-2">Verified Pipeline by Sector</div>
                @for (sec of pipelineBySector(); track sec.name) {
                  <div class="mb-2">
                    <div class="d-flex justify-content-between text-slate mb-1">
                      <span>{{ sec.name }}</span>
                      <span class="fw-bold text-navy">{{ sec.count }} Deals</span>
                    </div>
                    <div class="progress rounded-pill" style="height: 6px;">
                      <div class="progress-bar rounded-pill" style="background: #10B981;" [style.width.%]="sec.percent"></div>
                    </div>
                  </div>
                }
              </div>
            </div>

            <!-- Portfolio & Communications Card -->
            <div class="vb-dash-card vb-subtle-card p-4">
              <h5 class="font-serif fw-bold text-navy mb-2">Portfolio & Diligence</h5>
              <p class="text-slate small mb-3">
                Monitor holding valuations, unrealized MOIC, and active MCA compliance filings across investments.
              </p>
              <div class="d-grid gap-2">
                <a routerLink="/investor/portfolio" class="btn btn-gold btn-sm rounded-pill">
                  Open Investment Portfolio →
                </a>
                <a routerLink="/investor/appointments" [queryParams]="{ tab: 'messages' }" class="btn btn-outline-navy btn-sm rounded-pill">
                  Direct Founder Messages
                </a>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Quick Request Pitch Modal -->
      @if (pitchTargetStartup) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 500px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="font-serif fw-bold text-navy mb-0">Request Pitch: {{ pitchTargetStartup.name }}</h5>
              <button type="button" class="btn-close" (click)="pitchTargetStartup = null"></button>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Preferred Pitch Date & Time (IST)</label>
              <input type="datetime-local" class="form-control" [(ngModel)]="pitchDateTime" />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Indicative Ticket Size (INR)</label>
              <input type="text" class="form-control" [(ngModel)]="pitchTicketRange" placeholder="₹1 Crore - ₹5 Crores" />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Thesis Notes for Founder</label>
              <textarea rows="3" class="form-control" [(ngModel)]="pitchNotes" placeholder="Share your fund focus or diligence questions..."></textarea>
            </div>
            @if (pitchSuccess()) {
              <div class="alert alert-success small py-2 mb-3">✓ Pitch request sent to founder successfully!</div>
            }
            <div class="d-flex justify-content-end gap-2 pt-2 border-top">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="pitchTargetStartup = null">Cancel</button>
              <button type="button" class="btn btn-gold py-2 px-4" (click)="submitPitchRequest()" [disabled]="isSubmittingPitch()">
                {{ isSubmittingPitch() ? 'Submitting...' : 'Send Pitch Request' }}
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
  activeTab = signal<'pitches' | 'meetings' | 'watchlist'>('pitches');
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
    this.pitchRequestService.createPitchRequest({
      startupId: this.pitchTargetStartup.id,
      preferredDate: this.pitchDateTime ? new Date(this.pitchDateTime).toISOString() : undefined,
      investmentRange: this.pitchTicketRange,
      notes: this.pitchNotes || 'Requesting executive pitch presentation & data room access.',
      meetingType: 'Online Pitch (Google Meet)'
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
