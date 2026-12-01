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
    <div class="explore-page py-5 bg-subtle min-vh-100" style="background-color: var(--color-bg-subtle);">
      <div class="container-xl">

        <!-- Header -->
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-5 pb-3 border-bottom">
          <div>
            <span class="badge-gold-subtle mb-2">Deal Discovery</span>
            <h1 class="display-6 font-serif fw-bold text-navy mb-1">Discover High-Growth Indian Startups</h1>
            <p class="text-slate small mb-0">Browse MCA & DPIIT verified investment opportunities across India</p>
          </div>
          <div class="mt-3 mt-md-0 d-flex gap-2">
            @if (authService.hasRole('FOUNDER')) {
              <a routerLink="/founder/startups" class="btn btn-gold btn-sm">
                + Register My Startup
              </a>
            }
          </div>
        </div>

        <!-- Filter Bar -->
        <div class="card border-0 shadow-sm rounded-4 p-3 mb-5 bg-white">
          <div class="row g-3 align-items-center">

            <div class="col-md-4">
              <label class="form-label small fw-semibold text-navy mb-1">Industry Sector</label>
              <select class="form-select rounded-3" [(ngModel)]="selectedIndustry" (change)="loadStartups()">
                <option value="">All Sectors</option>
                <option value="AI & DeepTech">AI & DeepTech</option>
                <option value="FinTech">FinTech</option>
                <option value="Healthcare & Life Sciences">Healthcare & Life Sciences</option>
                <option value="CleanTech & EV">CleanTech & EV</option>
                <option value="AgriTech">AgriTech</option>
                <option value="B2B SaaS">B2B SaaS</option>
              </select>
            </div>

            <div class="col-md-4">
              <label class="form-label small fw-semibold text-navy mb-1">Funding Stage</label>
              <select class="form-select rounded-3" [(ngModel)]="selectedStage" (change)="loadStartups()">
                <option value="">All Stages</option>
                <option value="Pre-Seed">Pre-Seed</option>
                <option value="Seed Round">Seed Round</option>
                <option value="Series A">Series A</option>
                <option value="Series B">Series B</option>
              </select>
            </div>

            <div class="col-md-4">
              <label class="form-label small fw-semibold text-navy mb-1">Hub / City</label>
              <select class="form-select rounded-3" [(ngModel)]="selectedCity" (change)="loadStartups()">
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
          <div class="text-center py-5">
            <div class="spinner-border text-gold" role="status">
              <span class="visually-hidden">Loading startups...</span>
            </div>
            <p class="text-slate small mt-2">Loading verified startup opportunities...</p>
          </div>
        } @else if (startups().length === 0) {
          <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white my-4">
            <div class="display-5 text-slate opacity-50 mb-3">🔍</div>
            <h4 class="fw-bold text-navy">No Startups Found</h4>
            <p class="text-slate small">Try adjusting your filters or sector criteria</p>
            <button class="btn btn-outline-navy btn-sm mx-auto rounded-pill" (click)="resetFilters()">
              Reset Filters
            </button>
          </div>
        } @else {
          <div class="row g-4">
            @for (startup of startups(); track startup.id) {
              <div class="col-lg-4 col-md-6">
                <div class="card h-100 border-0 rounded-4 shadow-sm p-4 card-hover bg-white d-flex flex-column justify-content-between position-relative">

                  <div>
                    <!-- Badges -->
                    <div class="d-flex align-items-center justify-content-between mb-3">
                      <span class="badge bg-light text-navy border px-2 py-1 rounded-pill small">{{ startup.industry }}</span>

                      @if (startup.verificationStatus === 'VERIFIED') {
                        <span class="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 rounded-pill small">
                          ✓ MCA Verified
                        </span>
                      } @else {
                        <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2 py-1 rounded-pill small">
                          Draft
                        </span>
                      }
                    </div>

                    <!-- Title & Description -->
                    <h4 class="fw-bold text-navy mb-1">{{ startup.name }}</h4>
                    @if (startup.cinLlpin) {
                      <div class="text-muted small mb-2" style="font-size: 0.72rem;">
                        CIN: <span class="text-navy fw-medium">{{ startup.cinLlpin }}</span>
                      </div>
                    }
                    <p class="text-slate small mb-4" style="line-height: 1.6; min-height: 60px;">{{ startup.shortDescription }}</p>

                    <!-- Metrics Box -->
                    <div class="bg-light p-3 rounded-3 mb-3">
                      <div class="d-flex justify-content-between small text-slate mb-2">
                        <span>Funding Target:</span>
                        <strong class="text-navy fs-6">{{ startup.fundingAmountRequired | inrCurrency }}</strong>
                      </div>
                      <div class="d-flex justify-content-between small text-slate mb-2">
                        <span>Stage:</span>
                        <span class="badge bg-white text-navy border">{{ startup.fundingStage || 'Seed' }}</span>
                      </div>
                      @if (startup.currentTraction) {
                        <div class="d-flex justify-content-between small text-slate">
                          <span>Traction:</span>
                          <span class="text-navy fw-medium text-end" style="max-width: 170px;">{{ startup.currentTraction }}</span>
                        </div>
                      }
                    </div>
                  </div>

                  <!-- Footer Actions -->
                  <div class="pt-3 border-top d-flex align-items-center justify-content-between mt-auto">
                    <span class="text-muted small">📍 {{ startup.city || startup.headquarters || 'India' }}</span>

                    <button
                      class="btn btn-gold btn-sm px-3 rounded-pill"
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
