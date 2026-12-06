import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { StartupIdeaService } from '../../../core/services/startup-idea.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { StartupIdea } from '../../../core/models/startup-idea.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-investor-idea-detail',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, InrCurrencyPipe, IstDatePipe],
  template: `
    <div class="investor-idea-detail-page">
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <a routerLink="/investor/explore" class="btn btn-outline-navy btn-sm rounded-pill px-3">
          ← Back to Startup Ideas
        </a>
        <a routerLink="/investor/meetings" class="btn btn-pill-subtle btn-sm rounded-pill px-3">
          View My Meetings →
        </a>
      </div>

      @if (feedback()) {
        <div class="alert border-0 rounded-4 shadow-sm py-2 px-3 mb-3 small d-flex justify-content-between align-items-center"
             [ngClass]="feedback()!.type === 'error' ? 'alert-danger' : 'alert-success'">
          <span>{{ feedback()!.text }}</span>
          <button type="button" class="btn-close btn-sm" (click)="feedback.set(null)"></button>
        </div>
      }

      @if (isLoading()) {
        <div class="vb-surface p-5 text-center">
          <div class="spinner-border text-gold" role="status"></div>
          <div class="text-muted small mt-2">Loading startup idea dossier...</div>
        </div>
      } @else if (error()) {
        <div class="vb-surface p-5 text-center">
          <h5 class="fw-bold text-navy mb-2">Startup Idea Unavailable</h5>
          <p class="text-slate small mb-3">{{ error() }}</p>
          <a routerLink="/investor/explore" class="btn btn-gold btn-sm rounded-pill px-4">Return to Explore</a>
        </div>
      } @else if (idea(); as d) {
        <!-- Hero Summary Header -->
        <div class="vb-surface p-4 mb-4">
          <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-start gap-3">
            <div>
              <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
                <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-1 small">
                  Admin Approved Idea
                </span>
                @if (d.industry) {
                  <span class="badge bg-light text-navy border rounded-pill px-2 py-1 small">{{ d.industry }}</span>
                }
                @if (d.startupStage) {
                  <span class="badge bg-light text-slate border rounded-pill px-2 py-1 small">{{ d.startupStage }}</span>
                }
                @if (d.startupVerificationStatus === 'VERIFIED') {
                  <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-1 small">
                    MCA Verified Entity
                  </span>
                }
              </div>

              <h1 class="font-serif fw-bold text-navy mb-1">{{ d.startupName }}</h1>
              @if (d.tagline) {
                <p class="text-gold fw-medium mb-2">{{ d.tagline }}</p>
              }
              <div class="d-flex flex-wrap gap-3 small text-slate">
                @if (d.location) { <span>📍 {{ d.location }}</span> }
                @if (d.websiteUrl) {
                  <a [href]="d.websiteUrl" target="_blank" rel="noopener noreferrer" class="text-navy fw-semibold text-decoration-none">
                    Website ↗
                  </a>
                }
                @if (d.submittedAt) { <span>Published {{ d.submittedAt | istDate:'date' }}</span> }
              </div>
            </div>

            <div class="d-flex flex-wrap gap-2 flex-shrink-0">
              <button
                type="button"
                class="btn btn-sm rounded-pill px-4"
                [ngClass]="d.hasExpressedInterest ? 'btn-success' : 'btn-outline-navy'"
                (click)="openInterestModal()">
                {{ d.hasExpressedInterest ? '✓ Interest Expressed' : 'Express Interest' }}
                @if (d.interestCount) {
                  <span class="ms-1 opacity-75">({{ d.interestCount }})</span>
                }
              </button>
              <button type="button" class="btn btn-gold btn-sm rounded-pill px-4" (click)="openMeetingModal()">
                Request Meeting
              </button>
            </div>
          </div>
        </div>

        <!-- Structured Sections A through H -->
        <div class="row g-4">
          <div class="col-lg-8 d-flex flex-column gap-4">
            <!-- Section A & B -->
            <div class="vb-surface p-4">
              <div class="text-gold font-mono small fw-semibold mb-1">SECTION A &amp; B</div>
              <h5 class="font-serif fw-bold text-navy mb-3">Basic Information &amp; Venture Overview</h5>
              <div class="row g-2 small mb-3 p-3 rounded-3 vb-subtle-card border">
                <div class="col-sm-4"><strong>Category:</strong> {{ d.category || '—' }}</div>
                <div class="col-sm-4"><strong>Stage:</strong> {{ d.startupStage || '—' }}</div>
                <div class="col-sm-4"><strong>Location:</strong> {{ d.location || '—' }}</div>
              </div>
              <div class="small d-flex flex-column gap-2 text-slate">
                <div><strong class="text-navy">Overview:</strong><div class="mt-1">{{ d.overview || '—' }}</div></div>
                @if (d.ideaOrigin) { <div><strong class="text-navy">Idea Origin:</strong><div class="mt-1">{{ d.ideaOrigin }}</div></div> }
                @if (d.problemSummary) { <div><strong class="text-navy">Problem Summary:</strong><div class="mt-1">{{ d.problemSummary }}</div></div> }
                @if (d.motivation) { <div><strong class="text-navy">Motivation:</strong><div class="mt-1">{{ d.motivation }}</div></div> }
                @if (d.uniqueValueProposition) { <div><strong class="text-navy">Unique Value Proposition:</strong><div class="mt-1">{{ d.uniqueValueProposition }}</div></div> }
                @if (d.mainInnovation) { <div><strong class="text-navy">Main Innovation:</strong><div class="mt-1">{{ d.mainInnovation }}</div></div> }
              </div>
            </div>

            <!-- Section C -->
            <div class="vb-surface p-4">
              <div class="text-gold font-mono small fw-semibold mb-1">SECTION C</div>
              <h5 class="font-serif fw-bold text-navy mb-3">Problem &amp; Solution</h5>
              <div class="small d-flex flex-column gap-2 text-slate">
                <div><strong class="text-navy">Problem Statement:</strong><div class="mt-1">{{ d.problemStatement || '—' }}</div></div>
                @if (d.marketChallenges) { <div><strong class="text-navy">Market Challenges:</strong><div class="mt-1">{{ d.marketChallenges }}</div></div> }
                <div><strong class="text-navy">Proposed Solution:</strong><div class="mt-1">{{ d.proposedSolution || '—' }}</div></div>
                @if (d.howItWorks) { <div><strong class="text-navy">How It Works:</strong><div class="mt-1">{{ d.howItWorks }}</div></div> }
                @if (d.keyFeatures) { <div><strong class="text-navy">Key Features:</strong><div class="mt-1">{{ d.keyFeatures }}</div></div> }
                @if (d.userBenefits) { <div><strong class="text-navy">User Benefits:</strong><div class="mt-1">{{ d.userBenefits }}</div></div> }
              </div>
            </div>

            <!-- Section D & E -->
            <div class="vb-surface p-4">
              <div class="text-gold font-mono small fw-semibold mb-1">SECTION D &amp; E</div>
              <h5 class="font-serif fw-bold text-navy mb-3">Target Market &amp; Business Model</h5>
              <div class="small d-flex flex-column gap-2 text-slate">
                <div><strong class="text-navy">Target Customers:</strong> {{ d.targetCustomers || '—' }}</div>
                @if (d.targetAudience) { <div><strong class="text-navy">Target Audience:</strong> {{ d.targetAudience }}</div> }
                <div class="row g-2">
                  <div class="col-sm-6"><strong class="text-navy">Market Segment:</strong> {{ d.marketSegment || '—' }}</div>
                  <div class="col-sm-6"><strong class="text-navy">Geographic Market:</strong> {{ d.geographicMarket || '—' }}</div>
                </div>
                @if (d.marketOpportunity) { <div><strong class="text-navy">Market Opportunity:</strong><div class="mt-1">{{ d.marketOpportunity }}</div></div> }
                @if (d.competitors) { <div><strong class="text-navy">Competitors:</strong> {{ d.competitors }}</div> }
                @if (d.competitiveAdvantage) { <div><strong class="text-navy">Competitive Advantage:</strong> {{ d.competitiveAdvantage }}</div> }
                <hr class="my-1" />
                <div><strong class="text-navy">Revenue Model:</strong> {{ d.revenueModel || '—' }}</div>
                @if (d.pricingStrategy) { <div><strong class="text-navy">Pricing Strategy:</strong> {{ d.pricingStrategy }}</div> }
                @if (d.acquisitionStrategy) { <div><strong class="text-navy">Acquisition Strategy:</strong> {{ d.acquisitionStrategy }}</div> }
                @if (d.growthStrategy) { <div><strong class="text-navy">Growth Strategy:</strong> {{ d.growthStrategy }}</div> }
                @if (d.currentTraction) { <div><strong class="text-navy">Current Traction:</strong> {{ d.currentTraction }}</div> }
              </div>
            </div>

            <!-- Section F -->
            <div class="vb-surface p-4">
              <div class="text-gold font-mono small fw-semibold mb-1">SECTION F</div>
              <h5 class="font-serif fw-bold text-navy mb-3">Progress &amp; Future Vision</h5>
              <div class="small d-flex flex-column gap-2 text-slate">
                <div class="row g-2">
                  <div class="col-sm-6"><strong class="text-navy">Development Stage:</strong> {{ d.developmentStage || '—' }}</div>
                  <div class="col-sm-6"><strong class="text-navy">Existing Users:</strong> {{ d.existingUsers || '—' }}</div>
                </div>
                @if (d.achievements) { <div><strong class="text-navy">Achievements:</strong><div class="mt-1">{{ d.achievements }}</div></div> }
                @if (d.futureRoadmap) { <div><strong class="text-navy">Future Roadmap:</strong><div class="mt-1">{{ d.futureRoadmap }}</div></div> }
                @if (d.expansionPlans) { <div><strong class="text-navy">Expansion Plans:</strong><div class="mt-1">{{ d.expansionPlans }}</div></div> }
                @if (d.longTermVision) { <div><strong class="text-navy">Long-Term Vision:</strong><div class="mt-1">{{ d.longTermVision }}</div></div> }
              </div>
            </div>
          </div>

          <!-- Right Sidebar: Section G & H + Direct Actions -->
          <div class="col-lg-4 d-flex flex-column gap-4">
            <!-- Section H: Investment Requirements -->
            <div class="vb-surface p-4 border-start border-4" style="border-left-color: var(--vb-accent) !important;">
              <div class="text-gold font-mono small fw-semibold mb-1">SECTION H</div>
              <h5 class="font-serif fw-bold text-navy mb-3">Investment Requirements (INR)</h5>
              @if (d.investmentRequired) {
                <div class="p-3 rounded-3 vb-subtle-card border mb-3">
                  <div class="text-muted small">Target Raise</div>
                  <div class="fs-3 fw-bold text-gold font-mono">{{ (d.investmentAmount || 0) | inrCurrency }}</div>
                  <div class="small text-navy fw-semibold mt-1">{{ d.fundingStage || 'Stage Open' }}</div>
                </div>
                <div class="small d-flex flex-column gap-2 text-slate">
                  <div><strong class="text-navy">Preferred Investor Type:</strong> {{ d.preferredInvestorType || 'Angel / VC' }}</div>
                  <div><strong class="text-navy">Fund Utilization:</strong><div class="mt-1">{{ d.fundUtilization || '—' }}</div></div>
                </div>
              } @else {
                <p class="small text-slate mb-0">This venture has not indicated active external fundraising at this time.</p>
              }
            </div>

            <!-- Section G: Founder & Team (No private email/phone exposed) -->
            <div class="vb-surface p-4">
              <div class="text-gold font-mono small fw-semibold mb-1">SECTION G</div>
              <h5 class="font-serif fw-bold text-navy mb-3">Founder &amp; Team</h5>
              <div class="small d-flex flex-column gap-2 text-slate">
                <div><strong class="text-navy">Lead Founder:</strong> {{ d.founderName || 'Founder' }}</div>
                <div><strong class="text-navy">Role:</strong> {{ d.founderRole || 'Founder' }}</div>
                <div><strong class="text-navy">Team Size:</strong> {{ d.teamSize || 1 }} member(s)</div>
                @if (d.teamBackground) { <div><strong class="text-navy">Team Background:</strong><div class="mt-1">{{ d.teamBackground }}</div></div> }
                @if (d.relevantExperience) { <div><strong class="text-navy">Relevant Experience:</strong><div class="mt-1">{{ d.relevantExperience }}</div></div> }
              </div>

              <div class="d-grid gap-2 mt-4 pt-3 border-top">
                <button type="button" class="btn btn-gold btn-sm rounded-pill" (click)="openMeetingModal()">
                  Request Meeting with Founder
                </button>
                <button type="button" class="btn btn-outline-navy btn-sm rounded-pill" (click)="openInterestModal()">
                  {{ d.hasExpressedInterest ? 'Update Interest Note' : 'Express Interest' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Express Interest Modal -->
      @if (showInterestModal()) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 480px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-navy mb-0">Express Investment Interest</h5>
              <button type="button" class="btn-close" (click)="showInterestModal.set(false)"></button>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Optional Investment Thesis / Mandate Note</label>
              <textarea rows="3" class="form-control" [(ngModel)]="interestNotes" placeholder="Share ticket alignment, sector focus, or key questions..."></textarea>
            </div>
            <div class="d-flex justify-content-end gap-2 pt-2 border-top">
              <button type="button" class="btn btn-pill-subtle px-3" (click)="showInterestModal.set(false)">Cancel</button>
              <button type="button" class="btn btn-gold px-4" [disabled]="isSubmittingAction()" (click)="submitInterest()">
                {{ isSubmittingAction() ? 'Saving...' : 'Confirm Interest' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Request Meeting Modal -->
      @if (showMeetingModal() && idea(); as d) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 500px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-navy mb-0">Request Meeting: {{ d.startupName }}</h5>
              <button type="button" class="btn-close" (click)="showMeetingModal.set(false)"></button>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Meeting Title</label>
              <input type="text" class="form-control" [(ngModel)]="meetingTitle" />
            </div>
            <div class="row g-2 mb-3">
              <div class="col-sm-8">
                <label class="form-label small fw-semibold text-navy">Preferred Date &amp; Time (IST)</label>
                <input type="datetime-local" class="form-control" [(ngModel)]="meetingDateTime" />
              </div>
              <div class="col-sm-4">
                <label class="form-label small fw-semibold text-navy">Duration</label>
                <select class="form-select" [(ngModel)]="meetingDuration">
                  <option [ngValue]="30">30 mins</option>
                  <option [ngValue]="45">45 mins</option>
                  <option [ngValue]="60">60 mins</option>
                </select>
              </div>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Agenda / Notes</label>
              <textarea rows="3" class="form-control" [(ngModel)]="meetingNotes" placeholder="Topics to discuss during the founder meeting..."></textarea>
            </div>
            @if (meetingError()) {
              <div class="alert alert-danger py-2 px-3 small mb-3">{{ meetingError() }}</div>
            }
            <div class="d-flex justify-content-end gap-2 pt-2 border-top">
              <button type="button" class="btn btn-pill-subtle px-3" (click)="showMeetingModal.set(false)">Cancel</button>
              <button type="button" class="btn btn-gold px-4" [disabled]="isSubmittingAction()" (click)="submitMeetingRequest()">
                {{ isSubmittingAction() ? 'Requesting...' : 'Send Meeting Request' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class InvestorIdeaDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private ideaService = inject(StartupIdeaService);
  private appointmentService = inject(AppointmentService);

  idea = signal<StartupIdea | null>(null);
  isLoading = signal(true);
  error = signal<string | null>(null);
  feedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  showInterestModal = signal(false);
  interestNotes = '';

  showMeetingModal = signal(false);
  meetingTitle = '';
  meetingDateTime = '';
  meetingDuration = 45;
  meetingNotes = '';
  meetingError = signal<string | null>(null);
  isSubmittingAction = signal(false);

  ngOnInit(): void {
    const id = Number(this.route.snapshot.paramMap.get('id'));
    if (!id) {
      this.isLoading.set(false);
      this.error.set('Invalid startup idea identifier.');
      return;
    }
    this.ideaService.getInvestorIdeaDetail(id).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          this.idea.set(res.data);
        } else {
          this.error.set(res.message || 'Startup idea not found.');
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        this.error.set(err?.error?.message || 'Unable to load approved startup idea details.');
      }
    });
  }

  openInterestModal(): void {
    this.interestNotes = '';
    this.showInterestModal.set(true);
  }

  submitInterest(): void {
    const d = this.idea();
    if (!d) return;
    this.isSubmittingAction.set(true);
    this.ideaService.expressInterest(d.id, this.interestNotes).subscribe({
      next: (res) => {
        this.isSubmittingAction.set(false);
        this.showInterestModal.set(false);
        if (res.success && res.data) {
          this.idea.set(res.data);
        }
        this.feedback.set({ type: 'success', text: `Interest recorded for "${d.startupName}" and founder notified.` });
      },
      error: (err) => {
        this.isSubmittingAction.set(false);
        this.feedback.set({ type: 'error', text: err?.error?.message || 'Failed to record interest.' });
      }
    });
  }

  openMeetingModal(): void {
    const d = this.idea();
    if (!d) return;
    const tomorrow = new Date(Date.now() + 86400000);
    tomorrow.setHours(15, 0, 0, 0);
    this.meetingTitle = `Investor Introduction — ${d.startupName}`;
    this.meetingDateTime = tomorrow.toISOString().slice(0, 16);
    this.meetingDuration = 45;
    this.meetingNotes = '';
    this.meetingError.set(null);
    this.showMeetingModal.set(true);
  }

  submitMeetingRequest(): void {
    const d = this.idea();
    if (!d) return;
    if (!this.meetingDateTime) {
      this.meetingError.set('Please select a preferred future date and time.');
      return;
    }
    this.meetingError.set(null);
    this.isSubmittingAction.set(true);

    const isoTime = this.meetingDateTime.length === 16 ? `${this.meetingDateTime}:00` : this.meetingDateTime;
    this.appointmentService.createAppointment({
      hostUserId: d.founderId,
      recipientId: d.founderId,
      startupId: d.startupId || undefined,
      title: this.meetingTitle || `Investor Discussion: ${d.startupName}`,
      startTime: isoTime,
      scheduledTime: isoTime,
      durationMinutes: this.meetingDuration,
      appointmentType: 'PITCH_MEETING',
      meetingType: 'PITCH_MEETING',
      notes: this.meetingNotes || `Requested from Startup Idea profile: ${d.startupName}`
    }).subscribe({
      next: () => {
        this.isSubmittingAction.set(false);
        this.showMeetingModal.set(false);
        this.feedback.set({
          type: 'success',
          text: `Meeting request sent to ${d.founderName || 'founder'}. Track status in Meetings.`
        });
      },
      error: (err) => {
        this.isSubmittingAction.set(false);
        this.meetingError.set(err?.error?.message || 'Unable to send meeting request.');
      }
    });
  }
}
