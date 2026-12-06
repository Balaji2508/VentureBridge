import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { catchError } from 'rxjs/operators';
import { of, forkJoin } from 'rxjs';
import { StartupIdeaService } from '../../../core/services/startup-idea.service';
import { StartupService } from '../../../core/services/startup.service';
import { AuthService } from '../../../core/services/auth.service';
import { Startup } from '../../../core/models/startup.models';
import {
  IdeaSubmissionStatus,
  StartupIdea,
  StartupIdeaUpsertRequest
} from '../../../core/models/startup-idea.models';
import { FounderAppointmentsComponent } from './founder-appointments.component';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

interface IdeaSectionMeta {
  key: string;
  code: string;
  title: string;
  subtitle: string;
}

const IDEA_SECTIONS: IdeaSectionMeta[] = [
  { key: 'A', code: 'A', title: 'Basic Information', subtitle: 'Identity, sector, stage, and geography' },
  { key: 'B', code: 'B', title: 'Startup Overview', subtitle: 'Concept origin, motivation, and core innovation' },
  { key: 'C', code: 'C', title: 'Problem & Solution', subtitle: 'Market pain points, product flow, and user benefits' },
  { key: 'D', code: 'D', title: 'Target Market', subtitle: 'Audience segments, opportunity size, and moat' },
  { key: 'E', code: 'E', title: 'Business Model', subtitle: 'Revenue streams, pricing, GTM, and traction' },
  { key: 'F', code: 'F', title: 'Progress & Vision', subtitle: 'Build status, achievements, roadmap, and scale' },
  { key: 'G', code: 'G', title: 'Founder & Team', subtitle: 'Leadership background and domain capabilities' },
  { key: 'H', code: 'H', title: 'Investment (INR)', subtitle: 'Optional fundraising targets and investor fit' }
];

@Component({
  selector: 'app-founder-ideas-meetings',
  standalone: true,
  imports: [CommonModule, FormsModule, FounderAppointmentsComponent, InrCurrencyPipe, IstDatePipe],
  template: `
    <div class="founder-ideas-meetings-page">
      <!-- Page Header -->
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Founder Workspace</div>
          <h1 class="vb-page-title">Startup Ideas &amp; Meetings</h1>
          <p class="vb-page-subtitle">
            Craft structured venture submissions for Admin approval and manage investor &amp; customer meetings
          </p>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2">
          <div class="vb-segmented" role="tablist" aria-label="Startup Ideas and Meetings">
            <button
              type="button"
              role="tab"
              class="btn btn-sm"
              [class.active]="activeMainTab() === 'ideas'"
              (click)="activeMainTab.set('ideas')">
              My Startup Ideas ({{ ideas().length }})
            </button>
            <button
              type="button"
              role="tab"
              class="btn btn-sm"
              [class.active]="activeMainTab() === 'meetings'"
              (click)="activeMainTab.set('meetings')">
              Meetings
            </button>
          </div>

          @if (activeMainTab() === 'ideas' && !isFormOpen()) {
            <button type="button" class="btn btn-gold btn-sm d-inline-flex align-items-center gap-1" (click)="startNewIdea()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
              New Startup Idea
            </button>
          }
        </div>
      </div>

      @if (feedback()) {
        <div class="alert border-0 rounded-4 shadow-sm py-2 px-3 mb-3 small d-flex justify-content-between align-items-center"
             [ngClass]="feedback()!.type === 'error' ? 'alert-danger' : 'alert-success'">
          <span>{{ feedback()!.text }}</span>
          <button type="button" class="btn-close btn-sm" (click)="feedback.set(null)"></button>
        </div>
      }

      <!-- TAB 1: MY STARTUP IDEAS -->
      @if (activeMainTab() === 'ideas') {
        @if (!isFormOpen()) {
          <!-- KPI Row -->
          <div class="row g-3 mb-4">
            <div class="col-md-3 col-6">
              <div class="vb-surface p-3">
                <span class="text-slate small fw-semibold">Total Submissions</span>
                <h3 class="fw-bold text-navy font-mono mb-0 mt-1">{{ ideas().length }}</h3>
                <span class="text-muted" style="font-size: 0.72rem;">All idea drafts &amp; pitches</span>
              </div>
            </div>
            <div class="col-md-3 col-6">
              <div class="vb-surface p-3">
                <span class="text-slate small fw-semibold">Approved &amp; Live</span>
                <h3 class="fw-bold text-success font-mono mb-0 mt-1">{{ countByStatus('APPROVED') }}</h3>
                <span class="text-muted" style="font-size: 0.72rem;">Visible to Investors &amp; Buyers</span>
              </div>
            </div>
            <div class="col-md-3 col-6">
              <div class="vb-surface p-3">
                <span class="text-slate small fw-semibold">Under Admin Review</span>
                <h3 class="fw-bold text-warning-emphasis font-mono mb-0 mt-1">{{ countByStatus('SUBMITTED') }}</h3>
                <span class="text-muted" style="font-size: 0.72rem;">Awaiting approval</span>
              </div>
            </div>
            <div class="col-md-3 col-6">
              <div class="vb-surface p-3">
                <span class="text-slate small fw-semibold">Drafts / Revisions</span>
                <h3 class="fw-bold text-primary font-mono mb-0 mt-1">{{ countByStatus('DRAFT') + countByStatus('REJECTED') }}</h3>
                <span class="text-muted" style="font-size: 0.72rem;">Ready for editing</span>
              </div>
            </div>
          </div>

          <!-- Filter Bar -->
          <div class="vb-surface p-4">
            <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4 pb-3 border-bottom">
              <div class="d-flex flex-wrap gap-2">
                @for (st of ['ALL', 'DRAFT', 'SUBMITTED', 'APPROVED', 'REJECTED']; track st) {
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill px-3"
                    [ngClass]="statusFilter() === st ? 'btn-navy' : 'btn-pill-subtle'"
                    (click)="statusFilter.set(st)">
                    {{ st === 'ALL' ? 'All' : st }}
                  </button>
                }
              </div>
              <input
                type="text"
                class="form-control form-control-sm px-3"
                style="max-width: 260px;"
                placeholder="Search idea name or sector..."
                [(ngModel)]="searchTerm" />
            </div>

            @if (isLoading()) {
              <div class="row g-3">
                @for (n of [1, 2]; track n) {
                  <div class="col-md-6"><div class="vb-skeleton" style="height: 170px;"></div></div>
                }
              </div>
            } @else if (filteredIdeas().length === 0) {
              <div class="vb-empty-state border-0">
                <div class="vb-empty-icon mb-3">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/></svg>
                </div>
                <h5 class="fw-semibold text-navy mb-1">No Startup Ideas Yet</h5>
                <p class="text-slate small mb-3" style="max-width: 440px;">
                  Create a structured 8-section startup idea submission (Sections A–H) to showcase your venture to accredited investors and enterprise buyers.
                </p>
                <button type="button" class="btn btn-gold btn-sm rounded-pill px-4" (click)="startNewIdea()">
                  Create Startup Idea Submission
                </button>
              </div>
            } @else {
              <div class="row g-4">
                @for (idea of filteredIdeas(); track idea.id) {
                  <div class="col-lg-6">
                    <div class="vb-subtle-card rounded-4 p-4 h-100 d-flex flex-column justify-content-between border">
                      <div>
                        <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-2">
                          <div class="d-flex flex-wrap align-items-center gap-2">
                            <span class="badge rounded-pill px-2 py-1 small" [ngClass]="getStatusBadgeClass(idea.submissionStatus)">
                              {{ idea.submissionStatus }}
                            </span>
                            @if (idea.industry) {
                              <span class="badge bg-light text-navy border rounded-pill px-2 py-1 small">{{ idea.industry }}</span>
                            }
                            @if (idea.startupStage) {
                              <span class="badge bg-light text-slate border rounded-pill px-2 py-1 small">{{ idea.startupStage }}</span>
                            }
                          </div>
                          @if (idea.interestCount && idea.interestCount > 0) {
                            <span class="badge bg-gold-subtle text-navy border rounded-pill px-2 py-1 small">
                              {{ idea.interestCount }} Investor Interest{{ idea.interestCount > 1 ? 's' : '' }}
                            </span>
                          }
                        </div>

                        <h5 class="font-serif fw-bold text-navy mb-1">{{ idea.startupName }}</h5>
                        @if (idea.tagline) {
                          <p class="text-gold small fw-medium mb-2">{{ idea.tagline }}</p>
                        }
                        <p class="text-slate small mb-3" style="display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;">
                          {{ idea.overview || idea.problemSummary || 'Draft in progress — open editor to complete sections A–H.' }}
                        </p>

                        <div class="d-flex flex-wrap gap-3 small text-muted mb-3">
                          @if (idea.location) {
                            <span>📍 {{ idea.location }}</span>
                          }
                          @if (idea.investmentRequired) {
                            <span class="text-navy fw-semibold">Seeking {{ (idea.investmentAmount || 0) | inrCurrency }}</span>
                          } @else {
                            <span>Bootstrapped / Non-Dilutive</span>
                          }
                          @if (idea.submittedAt) {
                            <span>Submitted {{ idea.submittedAt | istDate:'date' }}</span>
                          }
                        </div>

                        @if (idea.adminFeedback) {
                          <div class="p-3 rounded-3 mb-3 small"
                               [ngClass]="idea.submissionStatus === 'REJECTED' ? 'bg-danger-subtle text-danger-emphasis border border-danger-subtle' : 'bg-success-subtle text-success-emphasis border border-success-subtle'">
                            <div class="fw-semibold mb-1">Admin Review Feedback:</div>
                            <div>{{ idea.adminFeedback }}</div>
                          </div>
                        }
                      </div>

                      <div class="d-flex flex-wrap gap-2 pt-3 border-top">
                        <button type="button" class="btn btn-outline-navy btn-sm" (click)="openPreview(idea)">
                          Preview
                        </button>
                        @if (canEdit(idea)) {
                          <button type="button" class="btn btn-outline-navy btn-sm" (click)="editIdea(idea)">
                            Edit Sections
                          </button>
                          <button type="button" class="btn btn-gold btn-sm" (click)="promptSubmitExisting(idea)">
                            Submit for Review
                          </button>
                          <button type="button" class="btn btn-outline-danger btn-sm ms-auto" (click)="deleteIdea(idea)">
                            Delete
                          </button>
                        }
                      </div>
                    </div>
                  </div>
                }
              </div>
            }
          </div>
        } @else {
          <!-- MULTI-SECTION STRUCTURED IDEA FORM (SECTIONS A-H) -->
          <div class="vb-surface p-4">
            <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 pb-3 border-bottom mb-4">
              <div>
                <span class="vb-eyebrow">{{ editingIdeaId() ? 'Editing Submission' : 'New Structured Idea' }}</span>
                <h4 class="font-serif fw-bold text-navy mb-0">
                  {{ form.startupName || 'Untitled Startup Idea' }}
                </h4>
              </div>

              <div class="d-flex flex-wrap gap-2">
                <button type="button" class="btn btn-pill-subtle btn-sm px-3" (click)="cancelForm()">
                  ← Back to List
                </button>
                <button type="button" class="btn btn-outline-navy btn-sm px-3" (click)="openFormPreview()">
                  Preview A–H
                </button>
                <button type="button" class="btn btn-outline-navy btn-sm px-3" [disabled]="isSaving()" (click)="saveDraft()">
                  {{ isSaving() ? 'Saving...' : 'Save Draft' }}
                </button>
                <button type="button" class="btn btn-gold btn-sm px-3" [disabled]="isSaving()" (click)="promptSubmitForm()">
                  Submit for Review
                </button>
              </div>
            </div>

            @if (formError()) {
              <div class="alert alert-danger rounded-3 py-2 px-3 small mb-4">
                {{ formError() }}
              </div>
            }

            <!-- Section Navigation Stepper (A-H) -->
            <div class="d-flex flex-wrap gap-2 mb-4 pb-3 border-bottom">
              @for (sec of sections; track sec.key; let idx = $index) {
                <button
                  type="button"
                  class="btn btn-sm rounded-3 px-3 py-2 text-start d-flex align-items-center gap-2 section-pill"
                  [class.active-sec]="activeSectionIndex() === idx"
                  (click)="activeSectionIndex.set(idx)">
                  <span class="sec-letter fw-bold font-mono">{{ sec.code }}</span>
                  <span class="small fw-semibold">{{ sec.title }}</span>
                </button>
              }
            </div>

            <!-- Active Section Header -->
            <div class="mb-4">
              <div class="text-gold fw-semibold small font-mono">SECTION {{ sections[activeSectionIndex()].code }} OF H</div>
              <h5 class="fw-bold text-navy mb-1">{{ sections[activeSectionIndex()].title }}</h5>
              <p class="text-slate small mb-0">{{ sections[activeSectionIndex()].subtitle }}</p>
            </div>

            <!-- SECTION A: Basic Information -->
            @if (activeSectionIndex() === 0) {
              <div class="row g-3">
                <div class="col-md-8">
                  <label class="form-label small fw-semibold text-navy">
                    Startup / Product Name <span class="text-danger">*</span>
                  </label>
                  <input type="text" class="form-control" maxlength="200" [(ngModel)]="form.startupName" placeholder="e.g. FinLedger Bharat" />
                  <small class="text-muted">{{ (form.startupName || '').length }}/200 characters</small>
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">Link Registered Startup (Optional)</label>
                  <select class="form-select" [(ngModel)]="form.startupId">
                    <option [ngValue]="null">Standalone / Pre-incorporation</option>
                    @for (s of founderStartups(); track s.id) {
                      <option [ngValue]="s.id">{{ s.name }} ({{ s.verificationStatus }})</option>
                    }
                  </select>
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">
                    One-Line Tagline <span class="text-danger">*</span>
                  </label>
                  <input type="text" class="form-control" maxlength="300" [(ngModel)]="form.tagline" placeholder="e.g. Automated GST reconciliation & working capital intelligence for MSMEs" />
                  <small class="text-muted">{{ (form.tagline || '').length }}/300 characters</small>
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">Industry <span class="text-danger">*</span></label>
                  <select class="form-select" [(ngModel)]="form.industry">
                    <option value="">Select Industry</option>
                    @for (ind of industries; track ind) {
                      <option [value]="ind">{{ ind }}</option>
                    }
                  </select>
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">Category</label>
                  <input type="text" class="form-control" maxlength="120" [(ngModel)]="form.category" placeholder="e.g. B2B SaaS, Infrastructure" />
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">Startup Stage <span class="text-danger">*</span></label>
                  <select class="form-select" [(ngModel)]="form.startupStage">
                    <option value="">Select Stage</option>
                    @for (stg of stages; track stg) {
                      <option [value]="stg">{{ stg }}</option>
                    }
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Primary Location (City, State) <span class="text-danger">*</span></label>
                  <input type="text" class="form-control" maxlength="150" [(ngModel)]="form.location" placeholder="e.g. Bengaluru, Karnataka" />
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Website / Product URL</label>
                  <input type="url" class="form-control" maxlength="500" [(ngModel)]="form.websiteUrl" placeholder="https://example.in" />
                </div>
              </div>
            }

            <!-- SECTION B: Product or Startup Overview -->
            @if (activeSectionIndex() === 1) {
              <div class="row g-3">
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Executive Overview <span class="text-danger">*</span></label>
                  <textarea rows="4" class="form-control" maxlength="4000" [(ngModel)]="form.overview" placeholder="Summarize what the product/startup does, who it serves, and why it matters now..."></textarea>
                  <small class="text-muted">{{ (form.overview || '').length }}/4000</small>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Origin of the Idea</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.ideaOrigin" placeholder="What insight or experience sparked this startup idea?"></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Problem Summary</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.problemSummary" placeholder="Concise summary of the core customer pain point..."></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Founder Motivation</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.motivation" placeholder="Why is your team deeply committed to solving this?"></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Unique Value Proposition</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.uniqueValueProposition" placeholder="Why customers choose you over status quo alternatives..."></textarea>
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Main Innovation / Differentiator</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.mainInnovation" placeholder="Describe the technical, operational, or business model breakthrough..."></textarea>
                </div>
              </div>
            }

            <!-- SECTION C: Problem and Solution -->
            @if (activeSectionIndex() === 2) {
              <div class="row g-3">
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Detailed Problem Statement <span class="text-danger">*</span></label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.problemStatement" placeholder="Quantify the inefficiency, cost, or friction faced by users today..."></textarea>
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Existing Market Challenges</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.marketChallenges" placeholder="Why have legacy vendors or manual workflows failed to fix this?"></textarea>
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Proposed Solution <span class="text-danger">*</span></label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.proposedSolution" placeholder="Explain how your product solves the problem clearly..."></textarea>
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">How It Works (Workflow / Architecture)</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.howItWorks" placeholder="Step-by-step product usage or technical architecture..."></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Key Features</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.keyFeatures" placeholder="Highlight primary capabilities or modules..."></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Customer / End-User Benefits</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.userBenefits" placeholder="Measurable ROI, time saved, compliance accuracy, or cost reduction..."></textarea>
                </div>
              </div>
            }

            <!-- SECTION D: Target Market -->
            @if (activeSectionIndex() === 3) {
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Target Customers <span class="text-danger">*</span></label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.targetCustomers" placeholder="Primary buyer personas and organization profiles (e.g., Mid-market CFOs)..."></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Target End-Users / Audience</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.targetAudience" placeholder="Day-to-day users interacting with your product..."></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Market Segment</label>
                  <input type="text" class="form-control" maxlength="200" [(ngModel)]="form.marketSegment" placeholder="e.g. Enterprise SaaS / B2B Fintech / D2C Healthcare" />
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Geographic Focus</label>
                  <input type="text" class="form-control" maxlength="200" [(ngModel)]="form.geographicMarket" placeholder="e.g. Tier 1 & Tier 2 India, APAC expansion" />
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Market Opportunity (TAM / SAM / SOM)</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.marketOpportunity" placeholder="Addressable market size in INR / USD and growth catalysts..."></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Key Competitors</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.competitors" placeholder="Direct and indirect alternatives in the market..."></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Competitive Advantage / Moat</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.competitiveAdvantage" placeholder="Proprietary data, distribution partnerships, switching costs, IP..."></textarea>
                </div>
              </div>
            }

            <!-- SECTION E: Business Model -->
            @if (activeSectionIndex() === 4) {
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Revenue Model <span class="text-danger">*</span></label>
                  <input type="text" class="form-control" maxlength="200" [(ngModel)]="form.revenueModel" placeholder="e.g. Annual SaaS Subscription + Usage Fee" />
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Pricing Strategy (INR)</label>
                  <textarea rows="2" class="form-control" maxlength="4000" [(ngModel)]="form.pricingStrategy" placeholder="Tier structure, ACV in INR, or transaction take-rate..."></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Customer Acquisition Strategy</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.acquisitionStrategy" placeholder="Outbound sales, partner channels, ecosystem integrations, PLG..."></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Growth &amp; Retention Strategy</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.growthStrategy" placeholder="Net dollar retention drivers and expansion playbook..."></textarea>
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Current Traction &amp; Unit Economics</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.currentTraction" placeholder="ARR/MRR in INR, active paying customers, pilots, growth rate..."></textarea>
                </div>
              </div>
            }

            <!-- SECTION F: Progress and Future Vision -->
            @if (activeSectionIndex() === 5) {
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Development Stage</label>
                  <input type="text" class="form-control" maxlength="120" [(ngModel)]="form.developmentStage" placeholder="e.g. Live Production v2.1, Beta Pilot" />
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Existing Users / Customers</label>
                  <input type="text" class="form-control" maxlength="4000" [(ngModel)]="form.existingUsers" placeholder="e.g. 42 paid enterprise logos, 18,000 MAU" />
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Key Achievements &amp; Milestones</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.achievements" placeholder="Awards, grants, partnerships, regulatory approvals, or customer wins..."></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">12–18 Month Product Roadmap</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.futureRoadmap" placeholder="Upcoming releases, compliance certifications, integrations..."></textarea>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Market Expansion Plans</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.expansionPlans" placeholder="New verticals, cities, or international geographies..."></textarea>
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Long-Term Vision</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.longTermVision" placeholder="Where will this company stand in 5–7 years?"></textarea>
                </div>
              </div>
            }

            <!-- SECTION G: Founder Information -->
            @if (activeSectionIndex() === 6) {
              <div class="row g-3">
                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">Lead Founder Name</label>
                  <input type="text" class="form-control" maxlength="150" [(ngModel)]="form.founderName" placeholder="Full Name" />
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">Founder Role / Designation</label>
                  <input type="text" class="form-control" maxlength="150" [(ngModel)]="form.founderRole" placeholder="e.g. Co-Founder & CEO" />
                </div>
                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">Core Team Size</label>
                  <input type="number" min="1" class="form-control" [(ngModel)]="form.teamSize" />
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Team Background &amp; Key Hires</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.teamBackground" placeholder="Co-founders, engineering/product leadership, academic & company pedigree..."></textarea>
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Relevant Domain Experience</label>
                  <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.relevantExperience" placeholder="Why this founding team has founder-market fit..."></textarea>
                </div>
              </div>
            }

            <!-- SECTION H: Investment Requirements (Optional, INR) -->
            @if (activeSectionIndex() === 7) {
              <div class="p-3 rounded-4 vb-subtle-card border mb-4">
                <div class="form-check form-switch">
                  <input
                    class="form-check-input"
                    type="checkbox"
                    id="seekingInvSwitch"
                    [(ngModel)]="form.investmentRequired" />
                  <label class="form-check-label fw-semibold text-navy" for="seekingInvSwitch">
                    This startup is actively raising investment (INR)
                  </label>
                </div>
                <p class="small text-slate mb-0 mt-1">
                  Investment fields are visible only to Admin reviewers and Investors — Enterprise Customers never see your fundraising metrics.
                </p>
              </div>

              @if (form.investmentRequired) {
                <div class="row g-3">
                  <div class="col-md-4">
                    <label class="form-label small fw-semibold text-navy">Target Funding Amount (INR ₹)</label>
                    <input type="number" min="0" class="form-control" [(ngModel)]="form.investmentAmount" placeholder="e.g. 25000000" />
                    @if (form.investmentAmount && form.investmentAmount > 0) {
                      <small class="text-gold fw-semibold">{{ form.investmentAmount | inrCurrency }}</small>
                    }
                  </div>
                  <div class="col-md-4">
                    <label class="form-label small fw-semibold text-navy">Preferred Investor Type</label>
                    <input type="text" class="form-control" maxlength="200" [(ngModel)]="form.preferredInvestorType" placeholder="e.g. Seed VC, Micro-VC, Angel Syndicate" />
                  </div>
                  <div class="col-md-4">
                    <label class="form-label small fw-semibold text-navy">Funding Round / Stage</label>
                    <select class="form-select" [(ngModel)]="form.fundingStage">
                      <option value="">Select Funding Stage</option>
                      @for (fst of ['Pre-Seed', 'Angel Round', 'Seed', 'Pre-Series A', 'Series A', 'Series B+']; track fst) {
                        <option [value]="fst">{{ fst }}</option>
                      }
                    </select>
                  </div>
                  <div class="col-12">
                    <label class="form-label small fw-semibold text-navy">Planned Fund Utilization</label>
                    <textarea rows="3" class="form-control" maxlength="4000" [(ngModel)]="form.fundUtilization" placeholder="Breakdown across product engineering (%), enterprise GTM (%), compliance/ops (%)..."></textarea>
                  </div>
                </div>
              }
            }

            <!-- Section Stepper Footer -->
            <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 pt-4 mt-4 border-top">
              <button
                type="button"
                class="btn btn-outline-navy btn-sm px-3"
                [disabled]="activeSectionIndex() === 0"
                (click)="activeSectionIndex.set(activeSectionIndex() - 1)">
                ← Previous Section
              </button>

              <div class="d-flex flex-wrap gap-2">
                @if (activeSectionIndex() < sections.length - 1) {
                  <button
                    type="button"
                    class="btn btn-navy btn-sm px-4"
                    (click)="activeSectionIndex.set(activeSectionIndex() + 1)">
                    Next: {{ sections[activeSectionIndex() + 1].title }} →
                  </button>
                } @else {
                  <button type="button" class="btn btn-outline-navy btn-sm px-3" (click)="openFormPreview()">
                    Preview Submission
                  </button>
                  <button type="button" class="btn btn-gold btn-sm px-4" [disabled]="isSaving()" (click)="promptSubmitForm()">
                    Submit Startup Idea
                  </button>
                }
              </div>
            </div>
          </div>
        }
      }

      <!-- TAB 2: MEETINGS (Cleanly Embedded without Messaging) -->
      @if (activeMainTab() === 'meetings') {
        <app-founder-appointments [embedded]="true"></app-founder-appointments>
      }

      <!-- PREVIEW MODAL (Sections A-H Read-Only View) -->
      @if (previewIdea()) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 820px; max-height: 88vh; overflow-y: auto;">
            <div class="d-flex justify-content-between align-items-start pb-3 border-bottom mb-3">
              <div>
                <span class="badge bg-gold-subtle text-navy border rounded-pill px-2 py-1 small mb-1">
                  {{ previewIdea()!.submissionStatus }}
                </span>
                <h4 class="font-serif fw-bold text-navy mb-0">{{ previewIdea()!.startupName }}</h4>
                @if (previewIdea()!.tagline) {
                  <div class="text-gold small mt-1">{{ previewIdea()!.tagline }}</div>
                }
              </div>
              <button type="button" class="btn-close" (click)="previewIdea.set(null)"></button>
            </div>

            <div class="d-flex flex-column gap-3 small">
              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section A — Basic Information</div>
                <div class="row g-2">
                  <div class="col-sm-4"><strong>Industry:</strong> {{ previewIdea()!.industry || '—' }}</div>
                  <div class="col-sm-4"><strong>Stage:</strong> {{ previewIdea()!.startupStage || '—' }}</div>
                  <div class="col-sm-4"><strong>Location:</strong> {{ previewIdea()!.location || '—' }}</div>
                  <div class="col-sm-6"><strong>Category:</strong> {{ previewIdea()!.category || '—' }}</div>
                  <div class="col-sm-6"><strong>Website:</strong> {{ previewIdea()!.websiteUrl || '—' }}</div>
                </div>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section B — Overview</div>
                <p class="mb-1"><strong>Overview:</strong> {{ previewIdea()!.overview || '—' }}</p>
                <p class="mb-1"><strong>Origin &amp; Motivation:</strong> {{ previewIdea()!.ideaOrigin || '—' }} {{ previewIdea()!.motivation }}</p>
                <p class="mb-0"><strong>UVP &amp; Innovation:</strong> {{ previewIdea()!.uniqueValueProposition || '—' }} — {{ previewIdea()!.mainInnovation || '' }}</p>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section C — Problem &amp; Solution</div>
                <p class="mb-1"><strong>Problem:</strong> {{ previewIdea()!.problemStatement || '—' }}</p>
                <p class="mb-1"><strong>Solution:</strong> {{ previewIdea()!.proposedSolution || '—' }}</p>
                <p class="mb-1"><strong>Key Features:</strong> {{ previewIdea()!.keyFeatures || '—' }}</p>
                <p class="mb-0"><strong>User Benefits:</strong> {{ previewIdea()!.userBenefits || '—' }}</p>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section D — Target Market</div>
                <p class="mb-1"><strong>Target Customers:</strong> {{ previewIdea()!.targetCustomers || '—' }}</p>
                <p class="mb-1"><strong>Segment &amp; Geography:</strong> {{ previewIdea()!.marketSegment || '—' }} ({{ previewIdea()!.geographicMarket || '—' }})</p>
                <p class="mb-0"><strong>Market Opportunity &amp; Advantage:</strong> {{ previewIdea()!.marketOpportunity || '—' }} | {{ previewIdea()!.competitiveAdvantage || '' }}</p>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section E — Business Model</div>
                <p class="mb-1"><strong>Revenue Model:</strong> {{ previewIdea()!.revenueModel || '—' }}</p>
                <p class="mb-1"><strong>Pricing &amp; GTM:</strong> {{ previewIdea()!.pricingStrategy || '—' }} / {{ previewIdea()!.acquisitionStrategy || '' }}</p>
                <p class="mb-0"><strong>Current Traction:</strong> {{ previewIdea()!.currentTraction || '—' }}</p>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section F — Progress &amp; Future Vision</div>
                <p class="mb-1"><strong>Stage &amp; Users:</strong> {{ previewIdea()!.developmentStage || '—' }} ({{ previewIdea()!.existingUsers || '—' }})</p>
                <p class="mb-1"><strong>Achievements:</strong> {{ previewIdea()!.achievements || '—' }}</p>
                <p class="mb-0"><strong>Roadmap &amp; Vision:</strong> {{ previewIdea()!.futureRoadmap || '—' }} — {{ previewIdea()!.longTermVision || '' }}</p>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section G — Founder Information</div>
                <p class="mb-1"><strong>Founder:</strong> {{ previewIdea()!.founderName || '—' }} ({{ previewIdea()!.founderRole || 'Founder' }}) • Team Size: {{ previewIdea()!.teamSize || 1 }}</p>
                <p class="mb-0"><strong>Background:</strong> {{ previewIdea()!.teamBackground || '—' }}</p>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-2">Section H — Investment Requirements (INR)</div>
                @if (previewIdea()!.investmentRequired) {
                  <p class="mb-1"><strong>Target Amount:</strong> {{ (previewIdea()!.investmentAmount || 0) | inrCurrency }} ({{ previewIdea()!.fundingStage || 'Round TBD' }})</p>
                  <p class="mb-1"><strong>Preferred Investor:</strong> {{ previewIdea()!.preferredInvestorType || 'Institutional / Angel' }}</p>
                  <p class="mb-0"><strong>Fund Utilization:</strong> {{ previewIdea()!.fundUtilization || '—' }}</p>
                } @else {
                  <p class="mb-0 text-slate">Bootstrapped / Not currently seeking external equity funding.</p>
                }
              </div>
            </div>

            <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
              <button type="button" class="btn btn-pill-subtle px-4" (click)="previewIdea.set(null)">Close Preview</button>
            </div>
          </div>
        </div>
      }

      <!-- CONFIRM FINAL SUBMISSION MODAL -->
      @if (showSubmitConfirm()) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 480px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-navy mb-0">Confirm Idea Submission</h5>
              <button type="button" class="btn-close" (click)="showSubmitConfirm.set(false)"></button>
            </div>
            <p class="text-slate small mb-3">
              Your structured startup idea <strong>{{ pendingSubmitLabel() }}</strong> will be locked and sent to the VentureBridge Admin team for review. Once approved, it becomes discoverable by verified Investors and Enterprise Customers.
            </p>
            <div class="d-flex justify-content-end gap-2 pt-2 border-top">
              <button type="button" class="btn btn-pill-subtle px-3" (click)="showSubmitConfirm.set(false)">Cancel</button>
              <button type="button" class="btn btn-gold px-4" [disabled]="isSaving()" (click)="confirmFinalSubmission()">
                {{ isSaving() ? 'Submitting...' : 'Confirm & Submit' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .section-pill {
      background-color: var(--color-bg-secondary);
      border: 1px solid var(--border-color);
      color: var(--color-text-secondary);
      transition: all 0.16s ease;
    }
    .section-pill:hover {
      border-color: var(--color-gold);
      color: var(--color-text-primary);
    }
    .section-pill.active-sec {
      background-color: rgba(197, 138, 40, 0.14);
      border-color: var(--color-gold);
      color: var(--color-text-primary);
    }
    .sec-letter {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      border-radius: 6px;
      background-color: var(--color-card-primary);
      border: 1px solid var(--border-color);
      font-size: 0.72rem;
    }
  `]
})
export class FounderIdeasMeetingsComponent implements OnInit {
  private ideaService = inject(StartupIdeaService);
  private startupService = inject(StartupService);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);

  readonly sections = IDEA_SECTIONS;
  readonly industries = ['FinTech', 'HealthTech', 'SaaS / Enterprise AI', 'EdTech', 'CleanTech', 'AgriTech', 'Logistics', 'DeepTech', 'D2C / Commerce', 'Other'];
  readonly stages = ['Idea / Concept', 'MVP / Prototype', 'Early Traction', 'Growth / Scaling', 'Profitable'];

  activeMainTab = signal<'ideas' | 'meetings'>('ideas');
  ideas = signal<StartupIdea[]>([]);
  founderStartups = signal<Startup[]>([]);
  isLoading = signal(true);
  isSaving = signal(false);
  statusFilter = signal('ALL');
  searchTerm = '';

  isFormOpen = signal(false);
  editingIdeaId = signal<number | null>(null);
  activeSectionIndex = signal(0);
  formError = signal<string | null>(null);
  feedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  previewIdea = signal<StartupIdea | null>(null);
  showSubmitConfirm = signal(false);
  pendingExistingIdeaToSubmit = signal<StartupIdea | null>(null);

  form: StartupIdeaUpsertRequest = this.createEmptyForm();

  filteredIdeas = computed(() => {
    const q = this.searchTerm.trim().toLowerCase();
    const st = this.statusFilter();
    return this.ideas().filter(i => {
      if (st !== 'ALL' && i.submissionStatus !== st) return false;
      if (!q) return true;
      return (
        (i.startupName || '').toLowerCase().includes(q) ||
        (i.tagline || '').toLowerCase().includes(q) ||
        (i.industry || '').toLowerCase().includes(q)
      );
    });
  });

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['tab'] === 'meetings') {
        this.activeMainTab.set('meetings');
      } else if (params['tab'] === 'ideas') {
        this.activeMainTab.set('ideas');
      }
    });
    this.loadInitialData();
  }

  loadInitialData(): void {
    this.isLoading.set(true);
    forkJoin({
      ideas: this.ideaService.getFounderIdeas().pipe(catchError(() => of(null))),
      startups: this.startupService.getMyStartups().pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ ideas, startups }) => {
        this.isLoading.set(false);
        if (ideas?.success && ideas.data) {
          this.ideas.set(ideas.data);
        }
        if (startups?.success && startups.data) {
          this.founderStartups.set(startups.data);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  refreshIdeas(): void {
    this.ideaService.getFounderIdeas().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.ideas.set(res.data);
        }
      }
    });
  }

  countByStatus(status: IdeaSubmissionStatus): number {
    return this.ideas().filter(i => i.submissionStatus === status).length;
  }

  canEdit(idea: StartupIdea): boolean {
    return idea.submissionStatus === 'DRAFT' || idea.submissionStatus === 'REJECTED';
  }

  getStatusBadgeClass(status: IdeaSubmissionStatus): string {
    switch (status) {
      case 'APPROVED': return 'bg-success-subtle text-success border border-success-subtle';
      case 'SUBMITTED': return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      case 'REJECTED': return 'bg-danger-subtle text-danger border border-danger-subtle';
      default: return 'bg-secondary-subtle text-secondary border';
    }
  }

  createEmptyForm(): StartupIdeaUpsertRequest {
    const user = this.authService.currentUser();
    return {
      startupId: null,
      startupName: '',
      tagline: '',
      industry: '',
      category: '',
      startupStage: '',
      location: '',
      websiteUrl: '',
      overview: '',
      ideaOrigin: '',
      problemSummary: '',
      motivation: '',
      uniqueValueProposition: '',
      mainInnovation: '',
      problemStatement: '',
      marketChallenges: '',
      proposedSolution: '',
      howItWorks: '',
      keyFeatures: '',
      userBenefits: '',
      targetCustomers: '',
      targetAudience: '',
      marketSegment: '',
      geographicMarket: '',
      marketOpportunity: '',
      competitors: '',
      competitiveAdvantage: '',
      revenueModel: '',
      pricingStrategy: '',
      acquisitionStrategy: '',
      growthStrategy: '',
      currentTraction: '',
      developmentStage: '',
      achievements: '',
      existingUsers: '',
      futureRoadmap: '',
      expansionPlans: '',
      longTermVision: '',
      founderName: user?.fullName || '',
      founderRole: 'Founder & CEO',
      teamSize: 1,
      teamBackground: '',
      relevantExperience: '',
      investmentRequired: false,
      investmentAmount: null,
      fundUtilization: '',
      preferredInvestorType: '',
      fundingStage: ''
    };
  }

  startNewIdea(): void {
    this.editingIdeaId.set(null);
    this.form = this.createEmptyForm();
    this.activeSectionIndex.set(0);
    this.formError.set(null);
    this.isFormOpen.set(true);
  }

  editIdea(idea: StartupIdea): void {
    this.editingIdeaId.set(idea.id);
    this.form = {
      startupId: idea.startupId ?? null,
      startupName: idea.startupName || '',
      tagline: idea.tagline || '',
      industry: idea.industry || '',
      category: idea.category || '',
      startupStage: idea.startupStage || '',
      location: idea.location || '',
      websiteUrl: idea.websiteUrl || '',
      overview: idea.overview || '',
      ideaOrigin: idea.ideaOrigin || '',
      problemSummary: idea.problemSummary || '',
      motivation: idea.motivation || '',
      uniqueValueProposition: idea.uniqueValueProposition || '',
      mainInnovation: idea.mainInnovation || '',
      problemStatement: idea.problemStatement || '',
      marketChallenges: idea.marketChallenges || '',
      proposedSolution: idea.proposedSolution || '',
      howItWorks: idea.howItWorks || '',
      keyFeatures: idea.keyFeatures || '',
      userBenefits: idea.userBenefits || '',
      targetCustomers: idea.targetCustomers || '',
      targetAudience: idea.targetAudience || '',
      marketSegment: idea.marketSegment || '',
      geographicMarket: idea.geographicMarket || '',
      marketOpportunity: idea.marketOpportunity || '',
      competitors: idea.competitors || '',
      competitiveAdvantage: idea.competitiveAdvantage || '',
      revenueModel: idea.revenueModel || '',
      pricingStrategy: idea.pricingStrategy || '',
      acquisitionStrategy: idea.acquisitionStrategy || '',
      growthStrategy: idea.growthStrategy || '',
      currentTraction: idea.currentTraction || '',
      developmentStage: idea.developmentStage || '',
      achievements: idea.achievements || '',
      existingUsers: idea.existingUsers || '',
      futureRoadmap: idea.futureRoadmap || '',
      expansionPlans: idea.expansionPlans || '',
      longTermVision: idea.longTermVision || '',
      founderName: idea.founderName || '',
      founderRole: idea.founderRole || '',
      teamSize: idea.teamSize || 1,
      teamBackground: idea.teamBackground || '',
      relevantExperience: idea.relevantExperience || '',
      investmentRequired: Boolean(idea.investmentRequired),
      investmentAmount: idea.investmentAmount ?? null,
      fundUtilization: idea.fundUtilization || '',
      preferredInvestorType: idea.preferredInvestorType || '',
      fundingStage: idea.fundingStage || ''
    };
    this.activeSectionIndex.set(0);
    this.formError.set(null);
    this.isFormOpen.set(true);
  }

  cancelForm(): void {
    this.isFormOpen.set(false);
    this.editingIdeaId.set(null);
    this.formError.set(null);
  }

  openPreview(idea: StartupIdea): void {
    this.previewIdea.set(idea);
  }

  openFormPreview(): void {
    const userId = this.authService.currentUser()?.id || 0;
    this.previewIdea.set({
      id: this.editingIdeaId() || 0,
      founderId: userId,
      ...this.form,
      submissionStatus: 'DRAFT'
    });
  }

  private validateDraft(): boolean {
    if (!this.form.startupName || !this.form.startupName.trim()) {
      this.formError.set('Startup / Product Name is required even when saving a draft.');
      this.activeSectionIndex.set(0);
      return false;
    }
    this.formError.set(null);
    return true;
  }

  private validateForFinalSubmit(payload: StartupIdeaUpsertRequest): string | null {
    if (!payload.startupName?.trim()) return 'Section A: Startup / Product Name is required.';
    if (!payload.tagline?.trim()) return 'Section A: Short tagline is required.';
    if (!payload.industry?.trim() || !payload.startupStage?.trim() || !payload.location?.trim()) {
      return 'Section A: Industry, Startup Stage, and Location are required.';
    }
    if (!payload.overview?.trim()) return 'Section B: Executive Overview is required.';
    if (!payload.problemStatement?.trim() || !payload.proposedSolution?.trim()) {
      return 'Section C: Problem Statement and Proposed Solution are required.';
    }
    if (!payload.targetCustomers?.trim()) return 'Section D: Target Customers is required.';
    if (!payload.revenueModel?.trim()) return 'Section E: Revenue Model is required.';
    return null;
  }

  saveDraft(): void {
    if (!this.validateDraft()) return;
    this.isSaving.set(true);
    const payload: StartupIdeaUpsertRequest = { ...this.form, submitNow: false };
    const id = this.editingIdeaId();
    const obs$ = id ? this.ideaService.updateIdea(id, payload) : this.ideaService.createIdea(payload);

    obs$.subscribe({
      next: (res) => {
        this.isSaving.set(false);
        if (res.success && res.data) {
          this.editingIdeaId.set(res.data.id);
          this.feedback.set({ type: 'success', text: 'Startup idea saved as draft.' });
          this.refreshIdeas();
        }
      },
      error: (err) => {
        this.isSaving.set(false);
        this.formError.set(err?.error?.message || 'Unable to save draft.');
      }
    });
  }

  promptSubmitForm(): void {
    const errMsg = this.validateForFinalSubmit(this.form);
    if (errMsg) {
      this.formError.set(errMsg);
      return;
    }
    this.formError.set(null);
    this.pendingExistingIdeaToSubmit.set(null);
    this.showSubmitConfirm.set(true);
  }

  promptSubmitExisting(idea: StartupIdea): void {
    const errMsg = this.validateForFinalSubmit(idea);
    if (errMsg) {
      this.feedback.set({ type: 'error', text: `${errMsg} Open "Edit Sections" to complete required fields.` });
      return;
    }
    this.pendingExistingIdeaToSubmit.set(idea);
    this.showSubmitConfirm.set(true);
  }

  pendingSubmitLabel(): string {
    return this.pendingExistingIdeaToSubmit()?.startupName || this.form.startupName || 'Startup Idea';
  }

  confirmFinalSubmission(): void {
    this.isSaving.set(true);
    const existing = this.pendingExistingIdeaToSubmit();
    if (existing) {
      this.ideaService.submitIdea(existing.id).subscribe({
        next: () => {
          this.isSaving.set(false);
          this.showSubmitConfirm.set(false);
          this.pendingExistingIdeaToSubmit.set(null);
          this.feedback.set({ type: 'success', text: `"${existing.startupName}" submitted for Admin review.` });
          this.refreshIdeas();
        },
        error: (err) => {
          this.isSaving.set(false);
          this.showSubmitConfirm.set(false);
          this.feedback.set({ type: 'error', text: err?.error?.message || 'Submission failed.' });
        }
      });
      return;
    }

    const payload: StartupIdeaUpsertRequest = { ...this.form, submitNow: true };
    const id = this.editingIdeaId();
    const obs$ = id ? this.ideaService.updateIdea(id, payload) : this.ideaService.createIdea(payload);

    obs$.subscribe({
      next: (res) => {
        this.isSaving.set(false);
        this.showSubmitConfirm.set(false);
        this.isFormOpen.set(false);
        this.editingIdeaId.set(null);
        this.feedback.set({
          type: 'success',
          text: `"${res.data?.startupName || 'Startup idea'}" submitted for Admin review.`
        });
        this.refreshIdeas();
      },
      error: (err) => {
        this.isSaving.set(false);
        this.showSubmitConfirm.set(false);
        this.formError.set(err?.error?.message || 'Failed to submit startup idea.');
      }
    });
  }

  deleteIdea(idea: StartupIdea): void {
    if (!confirm(`Delete "${idea.startupName}" permanently?`)) return;
    this.ideaService.deleteIdea(idea.id).subscribe({
      next: () => {
        this.feedback.set({ type: 'success', text: `"${idea.startupName}" deleted.` });
        this.refreshIdeas();
      },
      error: (err) => {
        this.feedback.set({ type: 'error', text: err?.error?.message || 'Could not delete startup idea.' });
      }
    });
  }
}
