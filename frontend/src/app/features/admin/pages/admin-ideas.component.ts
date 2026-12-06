import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StartupIdeaService } from '../../../core/services/startup-idea.service';
import { IdeaSubmissionStatus, StartupIdea } from '../../../core/models/startup-idea.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-admin-ideas',
  standalone: true,
  imports: [CommonModule, FormsModule, InrCurrencyPipe, IstDatePipe],
  template: `
    <div class="admin-ideas-page">
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Content Moderation &amp; Curation</div>
          <h1 class="vb-page-title">Startup Idea Review</h1>
          <p class="vb-page-subtitle">
            Review founder startup idea submissions (Sections A–H) before publishing them to Investor &amp; Customer discovery
          </p>
        </div>
      </div>

      @if (feedback()) {
        <div class="alert border-0 rounded-4 shadow-sm py-2 px-3 mb-3 small d-flex justify-content-between align-items-center"
             [ngClass]="feedback()!.type === 'error' ? 'alert-danger' : 'alert-success'">
          <span>{{ feedback()!.text }}</span>
          <button type="button" class="btn-close btn-sm" (click)="feedback.set(null)"></button>
        </div>
      }

      <!-- Status Tabs -->
      <div class="vb-surface p-4">
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4 pb-3 border-bottom">
          <div class="vb-segmented flex-wrap">
            @for (st of ['ALL', 'SUBMITTED', 'APPROVED', 'REJECTED', 'DRAFT']; track st) {
              <button
                type="button"
                class="btn btn-sm"
                [class.active]="activeStatus() === st"
                (click)="setStatusFilter(st)">
                {{ st }}
              </button>
            }
          </div>

          <input
            type="text"
            class="form-control form-control-sm px-3"
            style="max-width: 260px;"
            placeholder="Search startup, founder, sector..."
            [(ngModel)]="searchTerm" />
        </div>

        @if (isLoading()) {
          <div class="py-4">
            @for (n of [1,2,3]; track n) {
              <div class="vb-skeleton mb-2" style="height: 54px;"></div>
            }
          </div>
        } @else if (filteredIdeas().length === 0) {
          <div class="vb-empty-state border-0">
            <h5 class="fw-semibold text-navy mb-1">No Startup Ideas Found</h5>
            <p class="text-slate small mb-0">No founder startup ideas match the selected review filter.</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table vb-table table-hover align-middle mb-0 small">
              <thead class="table-light">
                <tr>
                  <th>Startup / Product</th>
                  <th>Founder</th>
                  <th>Industry &amp; Stage</th>
                  <th>Investment Need (INR)</th>
                  <th>Status</th>
                  <th>Submitted (IST)</th>
                  <th class="text-end">Review</th>
                </tr>
              </thead>
              <tbody>
                @for (idea of filteredIdeas(); track idea.id) {
                  <tr>
                    <td>
                      <div class="fw-bold text-navy">{{ idea.startupName }}</div>
                      <div class="text-muted text-truncate" style="max-width: 240px; font-size: 0.72rem;">{{ idea.tagline || '—' }}</div>
                    </td>
                    <td>
                      <div class="fw-medium text-navy">{{ idea.founderName || 'Founder' }}</div>
                      <div class="text-muted" style="font-size: 0.72rem;">{{ idea.location || 'India' }}</div>
                    </td>
                    <td>
                      <span class="badge bg-light text-navy border me-1">{{ idea.industry || 'Tech' }}</span>
                      <span class="text-slate">{{ idea.startupStage || '—' }}</span>
                    </td>
                    <td>
                      @if (idea.investmentRequired) {
                        <span class="fw-semibold text-gold">{{ (idea.investmentAmount || 0) | inrCurrency }}</span>
                      } @else {
                        <span class="text-muted">Bootstrapped</span>
                      }
                    </td>
                    <td>
                      <span class="badge rounded-pill px-2 py-1" [ngClass]="getBadgeClass(idea.submissionStatus)">
                        {{ idea.submissionStatus }}
                      </span>
                    </td>
                    <td class="font-mono text-slate">
                      {{ (idea.submittedAt || idea.updatedAt) | istDate:'date' }}
                    </td>
                    <td class="text-end">
                      <button type="button" class="btn btn-outline-navy btn-sm rounded-pill px-3" (click)="openReviewModal(idea)">
                        Inspect Sections A–H
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Full Structured Review Modal (Sections A-H) -->
      @if (selectedIdea()) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 880px; max-height: 90vh; overflow-y: auto;">
            <div class="d-flex justify-content-between align-items-start pb-3 border-bottom mb-3">
              <div>
                <div class="d-flex align-items-center gap-2 mb-1">
                  <span class="badge rounded-pill px-2 py-1 small" [ngClass]="getBadgeClass(selectedIdea()!.submissionStatus)">
                    {{ selectedIdea()!.submissionStatus }}
                  </span>
                  @if (selectedIdea()!.startupVerificationStatus) {
                    <span class="badge bg-light text-navy border rounded-pill px-2 py-1 small">
                      Linked Entity: {{ selectedIdea()!.startupVerificationStatus }}
                    </span>
                  }
                </div>
                <h4 class="font-serif fw-bold text-navy mb-0">{{ selectedIdea()!.startupName }}</h4>
                @if (selectedIdea()!.tagline) {
                  <div class="text-gold small mt-1">{{ selectedIdea()!.tagline }}</div>
                }
              </div>
              <button type="button" class="btn-close" (click)="closeModal()"></button>
            </div>

            <div class="d-flex flex-column gap-3 small mb-4">
              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section A — Basic Information</div>
                <div class="row g-2">
                  <div class="col-md-4"><strong>Industry:</strong> {{ selectedIdea()!.industry || '—' }}</div>
                  <div class="col-md-4"><strong>Category:</strong> {{ selectedIdea()!.category || '—' }}</div>
                  <div class="col-md-4"><strong>Stage:</strong> {{ selectedIdea()!.startupStage || '—' }}</div>
                  <div class="col-md-6"><strong>Location:</strong> {{ selectedIdea()!.location || '—' }}</div>
                  <div class="col-md-6"><strong>Website:</strong> {{ selectedIdea()!.websiteUrl || '—' }}</div>
                </div>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section B — Product / Startup Overview</div>
                <p class="mb-1"><strong>Overview:</strong> {{ selectedIdea()!.overview || '—' }}</p>
                <p class="mb-1"><strong>Idea Origin:</strong> {{ selectedIdea()!.ideaOrigin || '—' }}</p>
                <p class="mb-1"><strong>Problem Summary:</strong> {{ selectedIdea()!.problemSummary || '—' }}</p>
                <p class="mb-1"><strong>Motivation:</strong> {{ selectedIdea()!.motivation || '—' }}</p>
                <p class="mb-1"><strong>UVP:</strong> {{ selectedIdea()!.uniqueValueProposition || '—' }}</p>
                <p class="mb-0"><strong>Main Innovation:</strong> {{ selectedIdea()!.mainInnovation || '—' }}</p>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section C — Problem &amp; Solution</div>
                <p class="mb-1"><strong>Problem Statement:</strong> {{ selectedIdea()!.problemStatement || '—' }}</p>
                <p class="mb-1"><strong>Market Challenges:</strong> {{ selectedIdea()!.marketChallenges || '—' }}</p>
                <p class="mb-1"><strong>Proposed Solution:</strong> {{ selectedIdea()!.proposedSolution || '—' }}</p>
                <p class="mb-1"><strong>How It Works:</strong> {{ selectedIdea()!.howItWorks || '—' }}</p>
                <p class="mb-1"><strong>Key Features:</strong> {{ selectedIdea()!.keyFeatures || '—' }}</p>
                <p class="mb-0"><strong>User Benefits:</strong> {{ selectedIdea()!.userBenefits || '—' }}</p>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section D — Target Market</div>
                <p class="mb-1"><strong>Target Customers:</strong> {{ selectedIdea()!.targetCustomers || '—' }}</p>
                <p class="mb-1"><strong>Target Audience:</strong> {{ selectedIdea()!.targetAudience || '—' }}</p>
                <p class="mb-1"><strong>Segment / Geography:</strong> {{ selectedIdea()!.marketSegment || '—' }} ({{ selectedIdea()!.geographicMarket || '—' }})</p>
                <p class="mb-1"><strong>Market Opportunity:</strong> {{ selectedIdea()!.marketOpportunity || '—' }}</p>
                <p class="mb-1"><strong>Competitors:</strong> {{ selectedIdea()!.competitors || '—' }}</p>
                <p class="mb-0"><strong>Competitive Advantage:</strong> {{ selectedIdea()!.competitiveAdvantage || '—' }}</p>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section E — Business Model</div>
                <p class="mb-1"><strong>Revenue Model:</strong> {{ selectedIdea()!.revenueModel || '—' }}</p>
                <p class="mb-1"><strong>Pricing Strategy:</strong> {{ selectedIdea()!.pricingStrategy || '—' }}</p>
                <p class="mb-1"><strong>Acquisition Strategy:</strong> {{ selectedIdea()!.acquisitionStrategy || '—' }}</p>
                <p class="mb-1"><strong>Growth Strategy:</strong> {{ selectedIdea()!.growthStrategy || '—' }}</p>
                <p class="mb-0"><strong>Current Traction:</strong> {{ selectedIdea()!.currentTraction || '—' }}</p>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section F — Progress &amp; Future Vision</div>
                <p class="mb-1"><strong>Development Stage:</strong> {{ selectedIdea()!.developmentStage || '—' }} | <strong>Existing Users:</strong> {{ selectedIdea()!.existingUsers || '—' }}</p>
                <p class="mb-1"><strong>Achievements:</strong> {{ selectedIdea()!.achievements || '—' }}</p>
                <p class="mb-1"><strong>Future Roadmap:</strong> {{ selectedIdea()!.futureRoadmap || '—' }}</p>
                <p class="mb-1"><strong>Expansion Plans:</strong> {{ selectedIdea()!.expansionPlans || '—' }}</p>
                <p class="mb-0"><strong>Long-Term Vision:</strong> {{ selectedIdea()!.longTermVision || '—' }}</p>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section G — Founder &amp; Team</div>
                <p class="mb-1"><strong>Founder:</strong> {{ selectedIdea()!.founderName || '—' }} ({{ selectedIdea()!.founderRole || 'Founder' }}) • Team Size: {{ selectedIdea()!.teamSize || 1 }}</p>
                <p class="mb-1"><strong>Team Background:</strong> {{ selectedIdea()!.teamBackground || '—' }}</p>
                <p class="mb-0"><strong>Relevant Experience:</strong> {{ selectedIdea()!.relevantExperience || '—' }}</p>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section H — Investment Requirements (INR)</div>
                @if (selectedIdea()!.investmentRequired) {
                  <p class="mb-1"><strong>Target Investment:</strong> {{ (selectedIdea()!.investmentAmount || 0) | inrCurrency }} ({{ selectedIdea()!.fundingStage || 'Stage TBD' }})</p>
                  <p class="mb-1"><strong>Preferred Investor Type:</strong> {{ selectedIdea()!.preferredInvestorType || '—' }}</p>
                  <p class="mb-0"><strong>Fund Utilization:</strong> {{ selectedIdea()!.fundUtilization || '—' }}</p>
                } @else {
                  <p class="mb-0 text-slate">Bootstrapped / Not currently seeking external equity funding.</p>
                }
              </div>
            </div>

            <!-- Review Decision Box -->
            <div class="p-3 rounded-3 border bg-light-subtle mb-3">
              <label class="form-label small fw-semibold text-navy">
                Review Notes / Rejection Reason <span class="text-muted">(Required when rejecting)</span>
              </label>
              <textarea
                rows="2"
                class="form-control mb-2"
                [(ngModel)]="reviewFeedback"
                placeholder="Provide constructive review notes or specific revision requirements..."></textarea>
              @if (reviewError()) {
                <div class="text-danger small">{{ reviewError() }}</div>
              }
            </div>

            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-3 border-top">
              <button type="button" class="btn btn-pill-subtle px-3" (click)="closeModal()">Close</button>
              <div class="d-flex gap-2">
                <button
                  type="button"
                  class="btn btn-outline-danger rounded-pill px-4"
                  [disabled]="isSubmittingReview()"
                  (click)="submitReview('REJECTED')">
                  Reject with Reason
                </button>
                <button
                  type="button"
                  class="btn btn-success rounded-pill px-4"
                  [disabled]="isSubmittingReview()"
                  (click)="submitReview('APPROVED')">
                  Approve &amp; Publish
                </button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminIdeasComponent implements OnInit {
  private ideaService = inject(StartupIdeaService);

  ideas = signal<StartupIdea[]>([]);
  activeStatus = signal<string>('ALL');
  searchTerm = '';
  isLoading = signal(true);
  feedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  selectedIdea = signal<StartupIdea | null>(null);
  reviewFeedback = '';
  reviewError = signal<string | null>(null);
  isSubmittingReview = signal(false);

  filteredIdeas = computed(() => {
    const q = this.searchTerm.trim().toLowerCase();
    return this.ideas().filter(i =>
      !q ||
      (i.startupName || '').toLowerCase().includes(q) ||
      (i.founderName || '').toLowerCase().includes(q) ||
      (i.industry || '').toLowerCase().includes(q)
    );
  });

  ngOnInit(): void {
    this.loadIdeas();
  }

  setStatusFilter(status: string): void {
    this.activeStatus.set(status);
    this.loadIdeas();
  }

  loadIdeas(): void {
    this.isLoading.set(true);
    this.ideaService.getAdminIdeas(this.activeStatus()).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          this.ideas.set(res.data);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  getBadgeClass(status: IdeaSubmissionStatus): string {
    switch (status) {
      case 'APPROVED': return 'bg-success-subtle text-success border border-success-subtle';
      case 'SUBMITTED': return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      case 'REJECTED': return 'bg-danger-subtle text-danger border border-danger-subtle';
      default: return 'bg-secondary-subtle text-secondary border';
    }
  }

  openReviewModal(idea: StartupIdea): void {
    this.selectedIdea.set(idea);
    this.reviewFeedback = idea.adminFeedback || '';
    this.reviewError.set(null);
  }

  closeModal(): void {
    this.selectedIdea.set(null);
    this.reviewFeedback = '';
    this.reviewError.set(null);
  }

  submitReview(decision: 'APPROVED' | 'REJECTED'): void {
    const idea = this.selectedIdea();
    if (!idea) return;

    if (decision === 'REJECTED' && !this.reviewFeedback.trim()) {
      this.reviewError.set('A rejection reason is required so the founder can revise the startup idea.');
      return;
    }

    this.reviewError.set(null);
    this.isSubmittingReview.set(true);
    this.ideaService.reviewIdea(idea.id, decision, this.reviewFeedback.trim()).subscribe({
      next: () => {
        this.isSubmittingReview.set(false);
        this.closeModal();
        this.feedback.set({
          type: 'success',
          text: `"${idea.startupName}" ${decision === 'APPROVED' ? 'approved and published' : 'returned with feedback'}.`
        });
        this.loadIdeas();
      },
      error: (err) => {
        this.isSubmittingReview.set(false);
        this.reviewError.set(err?.error?.message || 'Unable to submit review decision.');
      }
    });
  }
}
