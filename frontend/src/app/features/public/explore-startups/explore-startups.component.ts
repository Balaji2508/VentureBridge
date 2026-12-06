import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { StartupService } from '../../../core/services/startup.service';
import { AuthService } from '../../../core/services/auth.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { Startup } from '../../../core/models/startup.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-explore-startups',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, InrCurrencyPipe],
  template: `
    <div class="explore-page py-4 py-lg-5 min-vh-100">
      <div class="container-xl">

        <!-- Header -->
        <div class="vb-page-header">
          <div>
            <div class="vb-eyebrow">Deal Discovery</div>
            <h1 class="vb-page-title">Discover High-Growth Indian Startups</h1>
            <p class="vb-page-subtitle">Browse MCA &amp; DPIIT verified investment opportunities across India</p>
          </div>
          <div class="d-flex gap-2">
            @if (authService.hasRole('FOUNDER')) {
              <a routerLink="/founder/startups" class="btn btn-gold btn-sm">
                Register Startup
              </a>
            }
          </div>
        </div>

        <!-- Filter Bar -->
        <div class="vb-surface p-3 mb-4">
          <div class="row g-3 align-items-end">
            <div class="col-md-4">
              <label class="form-label">Industry Sector</label>
              <select class="form-select form-select-sm" [(ngModel)]="selectedIndustry" (change)="loadStartups()">
                <option value="">All Sectors</option>
                <option value="AI & DeepTech">AI &amp; DeepTech</option>
                <option value="FinTech">FinTech</option>
                <option value="Healthcare & Life Sciences">Healthcare &amp; Life Sciences</option>
                <option value="CleanTech & EV">CleanTech &amp; EV</option>
                <option value="AgriTech">AgriTech</option>
                <option value="B2B SaaS">B2B SaaS</option>
              </select>
            </div>
            <div class="col-md-4">
              <label class="form-label">Funding Stage</label>
              <select class="form-select form-select-sm" [(ngModel)]="selectedStage" (change)="loadStartups()">
                <option value="">All Stages</option>
                <option value="Pre-Seed">Pre-Seed</option>
                <option value="Seed Round">Seed Round</option>
                <option value="Series A">Series A</option>
                <option value="Series B">Series B</option>
              </select>
            </div>
            <div class="col-md-4">
              <label class="form-label">Hub / City</label>
              <select class="form-select form-select-sm" [(ngModel)]="selectedCity" (change)="loadStartups()">
                <option value="">All Indian Hubs</option>
                <option value="Bengaluru">Bengaluru</option>
                <option value="Mumbai">Mumbai</option>
                <option value="Delhi">Delhi NCR</option>
                <option value="Hyderabad">Hyderabad</option>
                <option value="Chennai">Chennai</option>
                <option value="Pune">Pune</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Startups Grid -->
        @if (isLoading()) {
          <div class="row g-4">
            @for (n of [1, 2, 3, 4, 5, 6]; track n) {
              <div class="col-lg-4 col-md-6">
                <div class="vb-surface p-4" style="height: 260px;">
                  <div class="vb-skeleton mb-3" style="width: 45%; height: 18px;"></div>
                  <div class="vb-skeleton mb-2" style="width: 75%; height: 22px;"></div>
                  <div class="vb-skeleton mb-4" style="width: 100%; height: 48px;"></div>
                  <div class="vb-skeleton" style="width: 100%; height: 64px;"></div>
                </div>
              </div>
            }
          </div>
        } @else if (startups().length === 0) {
          <div class="vb-empty-state my-4">
            <div class="vb-kpi-icon vb-kpi-icon-navy mx-auto mb-3">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
            </div>
            <h5 class="fw-semibold text-navy mb-1">No Startups Match These Filters</h5>
            <p class="text-slate small mb-3">Try clearing or widening your sector, stage, or city criteria.</p>
            <button type="button" class="btn btn-outline-navy btn-sm" (click)="resetFilters()">
              Reset Filters
            </button>
          </div>
        } @else {
          <div class="row g-4">
            @for (startup of startups(); track startup.id) {
              <div class="col-lg-4 col-md-6">
                <div class="vb-surface vb-dash-card-hover h-100 p-4 d-flex flex-column justify-content-between">
                  <div>
                    <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
                      <span class="badge bg-light text-navy border px-2 py-1 rounded-pill" style="font-size: 0.72rem;">{{ startup.industry }}</span>
                      @if (startup.verificationStatus === 'VERIFIED') {
                        <span class="status-badge status-verified">MCA Verified</span>
                      } @else {
                        <span class="status-badge status-pending">Pending Verification</span>
                      }
                    </div>

                    <h5 class="fw-bold text-navy mb-1">{{ startup.name }}</h5>
                    @if (startup.cinLlpin) {
                      <div class="text-muted font-monospace mb-2" style="font-size: 0.72rem;">
                        CIN: <span class="text-navy">{{ startup.cinLlpin }}</span>
                      </div>
                    }
                    <p class="text-slate small mb-3 text-truncate-2" style="min-height: 40px;">{{ startup.shortDescription }}</p>

                    <div class="vb-subtle-card border rounded-3 p-3 mb-3">
                      <div class="d-flex justify-content-between small mb-1">
                        <span class="text-muted">Funding Target</span>
                        <strong class="text-navy tabular-nums">{{ startup.fundingAmountRequired | inrCurrency }}</strong>
                      </div>
                      <div class="d-flex justify-content-between small mb-1">
                        <span class="text-muted">Stage</span>
                        <span class="fw-semibold text-navy">{{ startup.fundingStage || 'Seed' }}</span>
                      </div>
                      @if (startup.currentTraction) {
                        <div class="d-flex justify-content-between small">
                          <span class="text-muted">Traction</span>
                          <span class="text-navy fw-medium text-end text-truncate" style="max-width: 170px;">{{ startup.currentTraction }}</span>
                        </div>
                      }
                    </div>
                  </div>

                  <div class="pt-3 border-top d-flex align-items-center justify-content-between mt-auto">
                    <span class="text-muted small d-inline-flex align-items-center gap-1">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                      <span>{{ startup.city || startup.headquarters || 'India' }}</span>
                    </span>

                    <button
                      type="button"
                      class="btn btn-gold btn-sm"
                      (click)="openMeetingModal(startup)">
                      Request Pitch
                    </button>
                  </div>
                </div>
              </div>
            }
          </div>
        }

      </div>

      <!-- Quick Pitch Meeting Booking Modal -->
      @if (selectedStartupForMeeting) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <div>
                <h5 class="fw-bold text-navy mb-0">Schedule Pitch Meeting</h5>
                <span class="text-slate small">With Founder of {{ selectedStartupForMeeting.name }}</span>
              </div>
              <button class="btn-close" (click)="selectedStartupForMeeting = null"></button>
            </div>

            @if (!authService.isAuthenticated()) {
              <div class="text-center py-4">
                <p class="text-slate">Please sign in as an Investor or Customer to schedule an appointment with this startup.</p>
                <a routerLink="/login" class="btn btn-gold px-4 py-2">Sign In to Schedule</a>
              </div>
            } @else {
              @if (bookingSuccess) {
                <div class="alert alert-success py-2 px-3 small rounded-3 mb-3">
                  ✓ Meeting requested! The founder will confirm time and provide meeting link.
                </div>
              }
              <form (ngSubmit)="submitMeeting()">
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Meeting Date & Time (IST)</label>
                  <input type="datetime-local" class="form-control" [(ngModel)]="meetingTime" name="meetingTime" required />
                </div>
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Notes / Agenda</label>
                  <textarea class="form-control" rows="3" placeholder="Share your investment thesis or questions..." [(ngModel)]="meetingNotes" name="meetingNotes"></textarea>
                </div>
                <div class="d-flex justify-content-end gap-2">
                  <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="selectedStartupForMeeting = null">Cancel</button>
                  <button type="submit" class="btn btn-gold py-2 px-4" [disabled]="!meetingTime">Send Request</button>
                </div>
              </form>
            }
          </div>
        </div>
      }

    </div>
  `
})
export class ExploreStartupsComponent implements OnInit {
  private startupService = inject(StartupService);
  private appointmentService = inject(AppointmentService);
  authService = inject(AuthService);

  startups = signal<Startup[]>([]);
  isLoading = signal(true);

  selectedIndustry = '';
  selectedStage = '';
  selectedCity = '';

  selectedStartupForMeeting: Startup | null = null;
  meetingTime = '';
  meetingNotes = '';
  bookingSuccess = false;

  ngOnInit(): void {
    this.loadStartups();
  }

  loadStartups(): void {
    this.isLoading.set(true);
    this.startupService.getPublicStartups(this.selectedIndustry, this.selectedStage, this.selectedCity).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          this.startups.set(res.data.content || []);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        console.error('Error fetching startups', err);
      }
    });
  }

  resetFilters(): void {
    this.selectedIndustry = '';
    this.selectedStage = '';
    this.selectedCity = '';
    this.loadStartups();
  }

  openMeetingModal(startup: Startup): void {
    this.selectedStartupForMeeting = startup;
    this.bookingSuccess = false;
  }

  submitMeeting(): void {
    if (!this.selectedStartupForMeeting || !this.meetingTime) return;

    this.appointmentService.createAppointment({
      recipientId: this.selectedStartupForMeeting.founderId,
      startupId: this.selectedStartupForMeeting.id,
      scheduledTime: this.meetingTime,
      meetingType: 'PITCH_MEETING',
      notes: this.meetingNotes
    }).subscribe({
      next: () => {
        this.bookingSuccess = true;
        setTimeout(() => {
          this.selectedStartupForMeeting = null;
        }, 1500);
      },
      error: (err) => alert(err.error?.message || 'Failed to request meeting')
    });
  }
}
