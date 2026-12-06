import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { StartupService } from '../../../core/services/startup.service';
import { StartupIdeaService } from '../../../core/services/startup-idea.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { Startup } from '../../../core/models/startup.models';
import { StartupIdea } from '../../../core/models/startup-idea.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-investor-explore',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, InrCurrencyPipe],
  template: `
    <div class="investor-explore-page">
      <!-- Page Header & Section Switcher -->
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Deal Sourcing</div>
          <h1 class="vb-page-title">Explore Investment Opportunities</h1>
          <p class="vb-page-subtitle">Discover high-growth Indian startups raising capital with verified compliance</p>
        </div>

        <div class="vb-segmented" role="tablist" aria-label="Startup discovery sections">
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeTab() === 'ideas'"
            class="btn btn-sm"
            [class.active]="activeTab() === 'ideas'"
            (click)="setActiveTab('ideas')">
            Startup Ideas ({{ approvedIdeas().length }})
          </button>
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeTab() === 'discover'"
            class="btn btn-sm"
            [class.active]="activeTab() === 'discover'"
            (click)="setActiveTab('discover')">
            Registered Startups ({{ allStartups().length }})
          </button>
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeTab() === 'saved'"
            class="btn btn-sm"
            [class.active]="activeTab() === 'saved'"
            (click)="setActiveTab('saved')">
            Saved Startups ({{ savedStartups().length }})
          </button>
        </div>
      </div>

      <!-- Status / Error Toast -->
      @if (actionFeedback()) {
        <div class="alert border rounded-3 py-2 px-3 mb-3 small d-flex justify-content-between align-items-center"
          [ngClass]="actionFeedback()!.type === 'error' ? 'alert-danger' : 'alert-success'">
          <span>{{ actionFeedback()!.text }}</span>
          <button type="button" class="btn-close btn-sm" (click)="actionFeedback.set(null)"></button>
        </div>
      }

      <!-- Prioritization Notice -->
      @if (activeTab() === 'discover' && matchedCount() > 0) {
        <div class="mandate-match-banner rounded-3 px-3 py-2 mb-3 small d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2">
          <div class="d-flex align-items-center gap-2">
            <span class="badge-gold-subtle" style="font-size: 0.7rem;">Mandate Match</span>
            <span class="text-slate">
              Showing <strong class="text-navy">{{ matchedCount() }}</strong> startup(s) prioritized for your saved investment interests first.
            </span>
          </div>
          <a routerLink="/investor/portfolio" [queryParams]="{ tab: 'interests' }" class="text-gold fw-semibold text-decoration-none flex-shrink-0">
            Update Interests →
          </a>
        </div>
      }

      <!-- Filter Controls -->
      <div class="vb-surface p-3 mb-4">
        <div class="row g-3 align-items-center">
          <div class="col-12 col-md-6 col-xl-4">
            <div class="input-group input-group-sm">
              <span class="input-group-text">
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
              </span>
              <input
                type="text"
                class="form-control"
                placeholder="Search by startup name, sector, city..."
                [(ngModel)]="searchQuery"
                (ngModelChange)="onFilterChange()" />
            </div>
          </div>

          <div class="col-6 col-md-3 col-xl-2">
            <select class="form-select form-select-sm" [(ngModel)]="selectedIndustry" (ngModelChange)="onFilterChange()" aria-label="Filter by sector">
              <option value="">All Sectors</option>
              @for (ind of availableIndustries(); track ind) {
                <option [value]="ind">{{ ind }}</option>
              }
            </select>
          </div>

          <div class="col-6 col-md-3 col-xl-2">
            <select class="form-select form-select-sm" [(ngModel)]="selectedStage" (ngModelChange)="onFilterChange()" aria-label="Filter by stage">
              <option value="">All Stages</option>
              <option value="Idea / Concept">Idea / Concept</option>
              <option value="MVP / Prototype">MVP / Prototype</option>
              <option value="Early Traction">Early Traction</option>
              <option value="Growth / Scaling">Growth / Scaling</option>
              <option value="PRE_SEED">Pre-Seed</option>
              <option value="SEED">Seed Round</option>
              <option value="PRE_SERIES_A">Pre-Series A</option>
              <option value="SERIES_A">Series A</option>
              <option value="SERIES_B">Series B+</option>
            </select>
          </div>

          <div class="col-12 col-md-6 col-xl-2">
            @if (activeTab() === 'ideas') {
              <input
                type="text"
                class="form-control form-control-sm"
                placeholder="Filter location..."
                [(ngModel)]="selectedLocation"
                (ngModelChange)="onFilterChange()" />
            } @else {
              <button
                type="button"
                class="btn btn-sm w-100 fw-semibold"
                [ngClass]="verifiedOnly() ? 'btn-navy' : 'btn-pill-subtle'"
                (click)="toggleVerifiedOnly()">
                {{ verifiedOnly() ? 'MCA Verified Only' : 'Verified Only' }}
              </button>
            }
          </div>

          <div class="col-12 col-md-6 col-xl-2 d-flex justify-content-between justify-content-xl-end align-items-center gap-2">
            <span class="text-muted small tabular-nums">
              Showing: <strong class="text-navy">{{ activeTab() === 'ideas' ? displayedIdeas().length : displayedStartups().length }}</strong>
            </span>
            @if (hasActiveFilters()) {
              <button type="button" class="btn btn-link btn-sm text-gold p-0 text-decoration-none fw-semibold" (click)="resetFilters()">
                Reset
              </button>
            }
          </div>
        </div>
      </div>

      <!-- Approved Startup Ideas Grid -->
      @if (activeTab() === 'ideas') {
        @if (isLoading()) {
          <div class="row g-4">
            @for (n of [1, 2, 3]; track n) {
              <div class="col-md-6 col-xl-4">
                <div class="vb-surface p-4" style="height: 260px;">
                  <div class="vb-skeleton mb-3" style="width: 45%; height: 18px;"></div>
                  <div class="vb-skeleton mb-2" style="width: 75%; height: 22px;"></div>
                  <div class="vb-skeleton" style="width: 100%; height: 90px;"></div>
                </div>
              </div>
            }
          </div>
        } @else if (displayedIdeas().length === 0) {
          <div class="vb-empty-state">
            <h5 class="fw-semibold text-navy mb-1">No approved startup ideas match your filters</h5>
            <p class="text-slate small mb-3">Adjust your search keywords, sector, stage, or location filters.</p>
            <button type="button" class="btn btn-pill-subtle btn-sm" (click)="resetFilters()">
              Clear Filters
            </button>
          </div>
        } @else {
          <div class="row g-4">
            @for (idea of displayedIdeas(); track idea.id) {
              <div class="col-md-6 col-xl-4">
                <div class="vb-surface h-100 startup-deal-card transition-all" [class.verified-deal-border]="idea.startupVerificationStatus === 'VERIFIED'">
                  <div class="card-body p-4 d-flex flex-column h-100">
                    <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <div class="d-flex flex-wrap gap-1">
                        <span class="badge bg-subtle text-navy border small">{{ idea.industry || 'Technology' }}</span>
                        @if (idea.startupStage) {
                          <span class="badge bg-gold-subtle text-navy border small">{{ idea.startupStage }}</span>
                        }
                      </div>
                      <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill small">Approved</span>
                    </div>

                    <h5 class="font-serif fw-bold text-navy mb-1">{{ idea.startupName }}</h5>
                    @if (idea.tagline) {
                      <div class="text-gold small fw-medium mb-2">{{ idea.tagline }}</div>
                    }
                    <p class="text-slate small mb-3 flex-grow-1" style="display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;">
                      {{ idea.overview || idea.proposedSolution || idea.problemStatement }}
                    </p>

                    <div class="vb-subtle-card p-3 rounded-3 mb-3 small">
                      <div class="d-flex justify-content-between mb-1">
                        <span class="text-muted">Location</span>
                        <strong class="text-navy">{{ idea.location || 'India' }}</strong>
                      </div>
                      <div class="d-flex justify-content-between">
                        <span class="text-muted">Investment Ask</span>
                        @if (idea.investmentRequired) {
                          <strong class="text-gold font-mono">{{ (idea.investmentAmount || 0) | inrCurrency }}</strong>
                        } @else {
                          <strong class="text-navy">Bootstrapped</strong>
                        }
                      </div>
                    </div>

                    <div class="d-flex flex-wrap gap-2 mt-auto">
                      <button
                        type="button"
                        class="btn btn-sm rounded-pill px-3"
                        [ngClass]="idea.hasExpressedInterest ? 'btn-success' : 'btn-outline-secondary'"
                        (click)="expressInterestInIdea(idea)">
                        {{ idea.hasExpressedInterest ? '✓ Interested' : 'Interest' }}
                      </button>
                      <a [routerLink]="['/investor/ideas', idea.id]" class="btn btn-outline-navy btn-sm rounded-pill px-3 flex-grow-1 text-center text-decoration-none">
                        Full Idea (A–H)
                      </a>
                      <button type="button" class="btn btn-gold btn-sm rounded-pill px-3" (click)="openIdeaMeetingModal(idea)">
                        Meeting
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            }
          </div>
        }
      } @else {
      <!-- Startups Grid -->
      @if (isLoading()) {
        <div class="row g-4">
          @for (n of [1, 2, 3]; track n) {
            <div class="col-md-6 col-xl-4">
              <div class="vb-surface p-4" style="height: 260px;">
                <div class="vb-skeleton mb-3" style="width: 45%; height: 18px;"></div>
                <div class="vb-skeleton mb-2" style="width: 75%; height: 22px;"></div>
                <div class="vb-skeleton" style="width: 100%; height: 90px;"></div>
              </div>
            </div>
          }
        </div>
      } @else if (displayedStartups().length === 0) {
        <div class="vb-empty-state">
          @if (activeTab() === 'saved' && savedStartups().length === 0) {
            <h5 class="fw-semibold text-navy mb-1">No saved startups yet</h5>
            <p class="text-slate small mb-3">
              Shortlist high-potential startups from Discover Startups to track them here.
            </p>
            <button type="button" class="btn btn-gold btn-sm" (click)="setActiveTab('discover')">
              Browse Discover Startups
            </button>
          } @else {
            <h5 class="fw-semibold text-navy mb-1">No matching startups found</h5>
            <p class="text-slate small mb-3">Try adjusting your search criteria, sector, stage, or verification filter.</p>
            <button type="button" class="btn btn-pill-subtle btn-sm" (click)="resetFilters()">
              Clear Filters
            </button>
          }
        </div>
      } @else {
        <div class="row g-4">
          @for (startup of displayedStartups(); track startup.id) {
            <div class="col-md-6 col-xl-4">
              <div class="vb-surface h-100 startup-deal-card transition-all"
                [class.verified-deal-border]="isStartupVerified(startup)">
                <div class="card-body p-4 d-flex flex-column h-100">

                  <!-- Top Row: Sector & Verification Badge -->
                  <div class="d-flex justify-content-between align-items-start gap-2 mb-3">
                    <div class="min-w-0">
                      <div class="d-flex flex-wrap align-items-center gap-1 mb-1">
                        <span class="badge bg-subtle text-navy border small">{{ startup.industry || 'Technology' }}</span>
                        @if (startup.matchesInterests) {
                          <span
                            class="badge badge-interest-match rounded-pill small"
                            [title]="(startup.matchReasons || []).join(' • ')">
                            Matches Your Interests
                          </span>
                        }
                      </div>
                      <h5 class="fw-semibold text-navy mb-0 text-truncate" [title]="startup.name">{{ startup.name }}</h5>
                    </div>
                    <div class="flex-shrink-0">
                      @if (isStartupVerified(startup)) {
                        <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill small d-inline-flex align-items-center gap-1" title="MCA & PAN Verified">
                          <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                          MCA Verified
                        </span>
                      } @else {
                        <span class="badge bg-subtle text-muted border rounded-pill small">
                          Compliance Pending
                        </span>
                      }
                    </div>
                  </div>

                  <!-- Elevator Pitch -->
                  <p class="text-slate small mb-3 flex-grow-1">
                    {{ startup.shortDescription || 'Innovative Indian startup revolutionizing operations' }}
                  </p>

                  <!-- Statutory Compliance Mini-Summary for Verified Startups -->
                  @if (isStartupVerified(startup) && (startup.cinLlpin || startup.dpiitRecognitionNumber)) {
                    <div class="verified-meta-strip rounded-3 px-3 py-2 mb-3 small d-flex flex-wrap justify-content-between gap-2">
                      @if (startup.cinLlpin) {
                        <span class="text-success fw-medium font-mono" style="font-size: 0.72rem;">CIN: {{ startup.cinLlpin }}</span>
                      }
                      @if (startup.dpiitRecognitionNumber) {
                        <span class="text-navy fw-medium font-mono" style="font-size: 0.72rem;">DPIIT: {{ startup.dpiitRecognitionNumber }}</span>
                      }
                    </div>
                  }

                  <!-- Location & Stage -->
                  <div class="d-flex justify-content-between small text-slate py-2 border-top border-bottom mb-3">
                    <span class="d-inline-flex align-items-center gap-1">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                      {{ startup.city || 'India' }}{{ startup.state ? ', ' + startup.state : '' }}
                    </span>
                    <span class="fw-semibold text-navy">{{ startup.fundingStage || 'SEED' }}</span>
                  </div>

                  <!-- Financial Metrics -->
                  <div class="vb-subtle-card p-3 rounded-3 mb-3">
                    <div class="row g-2 text-center">
                      <div class="col-6 border-end">
                        <small class="text-muted d-block" style="font-size: 0.72rem;">TARGET RAISE</small>
                        <span class="fw-bold text-gold fs-6">
                          {{ (startup.fundingAmountRequired || 15000000) | inrCurrency }}
                        </span>
                      </div>
                      <div class="col-6">
                        <small class="text-muted d-block" style="font-size: 0.72rem;">VALUATION (PRE)</small>
                        <span class="fw-bold text-navy fs-6">
                          {{ (startup.valuation || 100000000) | inrCurrency }}
                        </span>
                      </div>
                    </div>
                  </div>

                  <!-- Card Action Buttons -->
                  <div class="d-flex flex-wrap gap-2 mt-auto">
                    <button
                      type="button"
                      class="btn btn-outline-secondary btn-sm rounded-pill px-3"
                      [class.btn-saved]="isSaved(startup.id)"
                      [disabled]="savingStartupId() === startup.id"
                      (click)="toggleSave(startup)">
                      {{ isSaved(startup.id) ? '★ Saved' : '☆ Save' }}
                    </button>
                    <button
                      type="button"
                      class="btn btn-outline-navy btn-sm rounded-pill px-3"
                      (click)="openDetailModal(startup)">
                      Details
                    </button>
                    <button
                      type="button"
                      class="btn btn-gold btn-sm flex-grow-1 rounded-pill"
                      (click)="openMeetingModal(startup)">
                      Request Meeting
                    </button>
                  </div>

                </div>
              </div>
            </div>
          }
        </div>
      }
      }

      <!-- Startup Details Modal -->
      @if (selectedStartupForDetails) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.6); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-lg modal-dialog-centered modal-dialog-scrollable">
            <div class="modal-content border-0 shadow-lg rounded-4">
              <div class="modal-header border-bottom px-4 pt-4 pb-3">
                <div>
                  <div class="d-flex align-items-center gap-2 mb-1">
                    <span class="badge bg-light text-navy border small">{{ selectedStartupForDetails.industry }}</span>
                    @if (isStartupVerified(selectedStartupForDetails)) {
                      <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill small">
                        ✓ MCA Verified
                      </span>
                    }
                  </div>
                  <h5 class="modal-title font-serif fw-bold text-navy mb-0">{{ selectedStartupForDetails.name }}</h5>
                </div>
                <button type="button" class="btn-close" (click)="selectedStartupForDetails = null"></button>
              </div>
              <div class="modal-body p-4">
                <p class="text-slate mb-3">
                  {{ selectedStartupForDetails.fullDescription || selectedStartupForDetails.shortDescription }}
                </p>

                <div class="row g-3 mb-4">
                  <div class="col-sm-4">
                    <div class="p-3 rounded-3 bg-light">
                      <small class="text-muted d-block" style="font-size: 0.7rem;">TARGET RAISE</small>
                      <strong class="text-gold">{{ (selectedStartupForDetails.fundingAmountRequired || 15000000) | inrCurrency }}</strong>
                    </div>
                  </div>
                  <div class="col-sm-4">
                    <div class="p-3 rounded-3 bg-light">
                      <small class="text-muted d-block" style="font-size: 0.7rem;">PRE-MONEY VALUATION</small>
                      <strong class="text-navy">{{ (selectedStartupForDetails.valuation || 100000000) | inrCurrency }}</strong>
                    </div>
                  </div>
                  <div class="col-sm-4">
                    <div class="p-3 rounded-3 bg-light">
                      <small class="text-muted d-block" style="font-size: 0.7rem;">STAGE & LOCATION</small>
                      <strong class="text-navy">{{ selectedStartupForDetails.fundingStage || 'SEED' }} • {{ selectedStartupForDetails.city || 'India' }}</strong>
                    </div>
                  </div>
                </div>

                <div class="row g-3 mb-3 small">
                  @if (selectedStartupForDetails.founderName) {
                    <div class="col-sm-6">
                      <span class="text-muted d-block">Founder</span>
                      <strong class="text-navy">{{ selectedStartupForDetails.founderName }}</strong>
                    </div>
                  }
                  @if (selectedStartupForDetails.currentTraction) {
                    <div class="col-sm-6">
                      <span class="text-muted d-block">Current Traction</span>
                      <strong class="text-navy">{{ selectedStartupForDetails.currentTraction }}</strong>
                    </div>
                  }
                  @if (selectedStartupForDetails.businessModel) {
                    <div class="col-sm-6">
                      <span class="text-muted d-block">Business Model</span>
                      <strong class="text-navy">{{ selectedStartupForDetails.businessModel }}</strong>
                    </div>
                  }
                  @if (selectedStartupForDetails.website) {
                    <div class="col-sm-6">
                      <span class="text-muted d-block">Website</span>
                      <a [href]="selectedStartupForDetails.website" target="_blank" rel="noopener noreferrer" class="text-gold fw-semibold text-decoration-none">
                        {{ selectedStartupForDetails.website }} ↗
                      </a>
                    </div>
                  }
                </div>

                @if (isStartupVerified(selectedStartupForDetails)) {
                  <div class="p-3 rounded-3 verified-meta-strip small">
                    <div class="fw-semibold text-success mb-2">Statutory Verification Identity</div>
                    <div class="d-flex justify-content-between py-1 border-bottom border-light">
                      <span class="text-slate">MCA CIN / LLPIN</span>
                      <strong class="text-navy font-monospace">{{ selectedStartupForDetails.cinLlpin || 'Verified on Registry' }}</strong>
                    </div>
                    <div class="d-flex justify-content-between py-1 border-bottom border-light">
                      <span class="text-slate">Company PAN</span>
                      <strong class="text-navy font-monospace">{{ selectedStartupForDetails.companyPan || 'Authenticated' }}</strong>
                    </div>
                    <div class="d-flex justify-content-between pt-1">
                      <span class="text-slate">DPIIT Recognition</span>
                      <strong class="text-navy font-monospace">{{ selectedStartupForDetails.dpiitRecognitionNumber || 'Verified' }}</strong>
                    </div>
                  </div>
                }
              </div>
              <div class="modal-footer border-top px-4 py-3 d-flex justify-content-between">
                <button
                  type="button"
                  class="btn btn-outline-secondary rounded-pill px-4"
                  [class.btn-saved]="isSaved(selectedStartupForDetails.id)"
                  (click)="toggleSave(selectedStartupForDetails)">
                  {{ isSaved(selectedStartupForDetails.id) ? '★ Remove from Saved' : '☆ Save Startup' }}
                </button>
                <div class="d-flex gap-2">
                  <button type="button" class="btn btn-outline-secondary rounded-pill px-3" (click)="selectedStartupForDetails = null">Close</button>
                  <button type="button" class="btn btn-gold rounded-pill px-4" (click)="openPitchFromDetails(selectedStartupForDetails)">
                    Request Meeting
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Meeting Request Modal -->
      @if (activeStartupForMeeting || activeIdeaForMeeting) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.6); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg rounded-4">
              <div class="modal-header border-bottom px-4 pt-4 pb-3">
                <h5 class="modal-title fw-bold text-navy">Request Founder Meeting</h5>
                <button type="button" class="btn-close" (click)="closeMeetingModal()"></button>
              </div>
              <div class="modal-body p-4">
                <p class="text-slate small mb-3">
                  Request an introductory discussion with the founders of <strong>{{ activeMeetingTitle() }}</strong>.
                </p>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">
                    Preferred Date & Time (IST) <span class="text-danger">*</span>
                  </label>
                  <input
                    type="datetime-local"
                    class="form-control rounded-3"
                    [(ngModel)]="meetingDateTime"
                    [min]="minMeetingDateTime"
                    [class.is-invalid]="meetingFormError()" />
                  @if (meetingFormError()) {
                    <div class="invalid-feedback d-block small">{{ meetingFormError() }}</div>
                  }
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Duration</label>
                  <select class="form-select rounded-3" [(ngModel)]="meetingDuration">
                    <option [value]="30">30 Minutes (Introduction)</option>
                    <option [value]="45">45 Minutes (Pitch & Q&A)</option>
                    <option [value]="60">60 Minutes (Deep Dive & Cap Table)</option>
                  </select>
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Meeting Notes / Investment Thesis</label>
                  <textarea rows="3" class="form-control rounded-3" [(ngModel)]="meetingNotes" placeholder="Share your firm's typical check size, domain focus, or specific questions..."></textarea>
                </div>

                @if (meetingSuccessMessage()) {
                  <div class="alert alert-success small py-2 mb-0">
                    {{ meetingSuccessMessage() }}
                  </div>
                }
                @if (meetingErrorMessage()) {
                  <div class="alert alert-danger small py-2 mb-0">
                    {{ meetingErrorMessage() }}
                  </div>
                }
              </div>
              <div class="modal-footer border-top px-4 py-3">
                <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="closeMeetingModal()">Cancel</button>
                <button type="button" class="btn btn-gold rounded-pill px-4" (click)="submitMeetingRequest()" [disabled]="isSubmittingMeeting()">
                  {{ isSubmittingMeeting() ? 'Sending Request...' : 'Send Meeting Request' }}
                </button>
              </div>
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

    .startup-deal-card {
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      border: 1px solid var(--border-light) !important;
    }
    .startup-deal-card:hover {
      transform: translateY(-4px);
      box-shadow: 0 12px 24px -10px rgba(16, 29, 54, 0.12) !important;
      border-color: var(--color-gold) !important;
    }
    .verified-deal-border {
      border-top: 3px solid #10B981 !important;
    }
    .verified-meta-strip {
      background-color: rgba(16, 185, 129, 0.08);
      border: 1px dashed rgba(16, 185, 129, 0.32);
    }
    .mandate-match-banner {
      background-color: var(--color-card-subtle);
      border: 1px solid var(--border-color);
    }
    .badge-interest-match {
      background-color: rgba(197, 138, 40, 0.14);
      color: var(--color-gold-dark);
      border: 1px solid rgba(197, 138, 40, 0.35);
      font-weight: 600;
    }
    :host-context([data-theme="dark"]) .badge-interest-match {
      background-color: rgba(233, 184, 95, 0.18);
      color: #E9B85F;
      border-color: rgba(233, 184, 95, 0.4);
    }
    .btn-saved {
      background-color: rgba(197, 138, 40, 0.15) !important;
      color: var(--color-gold-dark) !important;
      border-color: var(--color-gold) !important;
      font-weight: 600;
    }
    .btn-verified-active {
      background-color: rgba(16, 185, 129, 0.14) !important;
      color: #059669 !important;
      border: 1px solid rgba(16, 185, 129, 0.45) !important;
    }
    :host-context([data-theme="dark"]) .btn-saved {
      color: #E9B85F !important;
      border-color: #E9B85F !important;
    }
    :host-context([data-theme="dark"]) .btn-verified-active {
      background-color: rgba(74, 222, 128, 0.16) !important;
      color: #4ADE80 !important;
      border-color: rgba(74, 222, 128, 0.45) !important;
    }
  `]
})
export class InvestorExploreComponent implements OnInit {
  private startupService = inject(StartupService);
  private ideaService = inject(StartupIdeaService);
  private appointmentService = inject(AppointmentService);
  private route = inject(ActivatedRoute);

  approvedIdeas = signal<StartupIdea[]>([]);
  allStartups = signal<Startup[]>([]);
  savedStartups = signal<Startup[]>([]);
  isLoading = signal(true);
  savingStartupId = signal<number | null>(null);
  actionFeedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  activeTab = signal<'ideas' | 'discover' | 'saved'>('ideas');
  verifiedOnly = signal(false);

  searchQuery = '';
  selectedIndustry = '';
  selectedStage = '';
  selectedLocation = '';
  private filterTrigger = signal(0);

  selectedStartupForDetails: Startup | null = null;
  activeStartupForMeeting: Startup | null = null;
  activeIdeaForMeeting: StartupIdea | null = null;
  meetingDateTime = '';
  minMeetingDateTime = new Date().toISOString().slice(0, 16);
  meetingDuration = 45;
  meetingNotes = '';
  isSubmittingMeeting = signal(false);
  meetingFormError = signal<string | null>(null);
  meetingSuccessMessage = signal<string | null>(null);
  meetingErrorMessage = signal<string | null>(null);

  savedIdSet = computed(() => new Set(this.savedStartups().map(s => s.id)));
  matchedCount = computed(() => this.allStartups().filter(s => s.matchesInterests).length);

  availableIndustries = computed(() => {
    const defaults = ['FinTech', 'Enterprise SaaS', 'SaaS / Enterprise AI', 'HealthTech', 'EdTech', 'AgriTech', 'CleanTech', 'Logistics'];
    const dynamic = [
      ...this.approvedIdeas().map(i => (i.industry || '').trim()),
      ...this.allStartups().map(s => (s.industry || '').trim()),
      ...this.savedStartups().map(s => (s.industry || '').trim())
    ].filter(Boolean);
    return Array.from(new Set([...dynamic, ...defaults]));
  });

  displayedIdeas = computed(() => {
    this.filterTrigger();
    const q = this.searchQuery.trim().toLowerCase();
    const ind = this.selectedIndustry.trim().toLowerCase();
    const stg = this.selectedStage.trim().toLowerCase();
    const loc = this.selectedLocation.trim().toLowerCase();

    return this.approvedIdeas().filter(i => {
      if (ind && !(i.industry || '').toLowerCase().includes(ind)) return false;
      if (stg && !(i.startupStage || '').toLowerCase().includes(stg)) return false;
      if (loc && !(i.location || '').toLowerCase().includes(loc)) return false;
      if (!q) return true;
      return (
        (i.startupName || '').toLowerCase().includes(q) ||
        (i.tagline || '').toLowerCase().includes(q) ||
        (i.overview || '').toLowerCase().includes(q) ||
        (i.industry || '').toLowerCase().includes(q) ||
        (i.location || '').toLowerCase().includes(q)
      );
    });
  });

  displayedStartups = computed(() => {
    this.filterTrigger();
    const source = this.activeTab() === 'saved' ? this.savedStartups() : this.allStartups();
    return this.filterList(source);
  });

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['tab'] === 'saved') {
        this.activeTab.set('saved');
      } else if (params['tab'] === 'discover') {
        this.activeTab.set('discover');
      } else if (params['tab'] === 'ideas') {
        this.activeTab.set('ideas');
      }
      if (params['verified'] === 'true') {
        this.verifiedOnly.set(true);
        this.activeTab.set('discover');
      }
    });

    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    forkJoin({
      ideasRes: this.ideaService.getInvestorIdeas().pipe(catchError(() => of(null))),
      publicRes: this.startupService.getInvestorExploreStartups(undefined, undefined, undefined, 0, 100).pipe(catchError(() => of(null))),
      savedRes: this.startupService.getSavedStartups().pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ ideasRes, publicRes, savedRes }) => {
        if (ideasRes?.success && ideasRes.data) {
          this.approvedIdeas.set(ideasRes.data);
        }
        if (publicRes?.success && publicRes.data) {
          const list: Startup[] = publicRes.data.content || (publicRes.data as unknown as Startup[]);
          this.allStartups.set(list);
        }
        if (savedRes?.success && savedRes.data) {
          this.savedStartups.set(savedRes.data);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  setActiveTab(tab: 'ideas' | 'discover' | 'saved'): void {
    this.activeTab.set(tab);
  }

  toggleVerifiedOnly(): void {
    this.verifiedOnly.update(v => !v);
  }

  onFilterChange(): void {
    this.filterTrigger.update(n => n + 1);
  }

  hasActiveFilters(): boolean {
    return !!(this.searchQuery.trim() || this.selectedIndustry || this.selectedStage || this.selectedLocation.trim() || this.verifiedOnly());
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.selectedIndustry = '';
    this.selectedStage = '';
    this.selectedLocation = '';
    this.verifiedOnly.set(false);
    this.onFilterChange();
  }

  expressInterestInIdea(idea: StartupIdea): void {
    this.ideaService.expressInterest(idea.id).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.approvedIdeas.update(list => list.map(i => i.id === idea.id ? res.data : i));
        }
        this.actionFeedback.set({ type: 'success', text: `Expressed interest in "${idea.startupName}". Founder notified.` });
      },
      error: (err) => {
        this.actionFeedback.set({ type: 'error', text: err?.error?.message || 'Unable to record interest.' });
      }
    });
  }

  isStartupVerified(startup: Startup): boolean {
    return startup.verificationStatus === 'VERIFIED' || !!startup.isVerified;
  }

  isSaved(id: number): boolean {
    return this.savedIdSet().has(id);
  }

  toggleSave(startup: Startup): void {
    const currentlySaved = this.isSaved(startup.id);
    const previousSaved = this.savedStartups();
    this.savingStartupId.set(startup.id);
    this.actionFeedback.set(null);

    if (currentlySaved) {
      this.savedStartups.update(list => list.filter(x => x.id !== startup.id));
      this.startupService.unsaveStartup(startup.id).subscribe({
        next: () => {
          this.savingStartupId.set(null);
        },
        error: () => {
          this.savedStartups.set(previousSaved);
          this.savingStartupId.set(null);
          this.actionFeedback.set({ type: 'error', text: `Could not remove ${startup.name} from saved startups.` });
        }
      });
    } else {
      this.savedStartups.update(list => [startup, ...list]);
      this.startupService.saveStartup(startup.id).subscribe({
        next: () => {
          this.savingStartupId.set(null);
        },
        error: () => {
          this.savedStartups.set(previousSaved);
          this.savingStartupId.set(null);
          this.actionFeedback.set({ type: 'error', text: `Could not save ${startup.name}. Please try again.` });
        }
      });
    }
  }

  private filterList(source: Startup[]): Startup[] {
    let list = source;

    if (this.verifiedOnly()) {
      list = list.filter(s => this.isStartupVerified(s));
    }

    if (this.searchQuery.trim()) {
      const q = this.searchQuery.trim().toLowerCase();
      list = list.filter(s =>
        s.name.toLowerCase().includes(q) ||
        (s.shortDescription && s.shortDescription.toLowerCase().includes(q)) ||
        (s.industry && s.industry.toLowerCase().includes(q)) ||
        (s.city && s.city.toLowerCase().includes(q)) ||
        (s.state && s.state.toLowerCase().includes(q))
      );
    }

    if (this.selectedIndustry) {
      const target = this.selectedIndustry.toLowerCase();
      list = list.filter(s => {
        const ind = (s.industry || '').toLowerCase();
        return ind === target || ind.includes(target) || target.includes(ind);
      });
    }

    if (this.selectedStage) {
      const targetNorm = this.normalizeStage(this.selectedStage);
      list = list.filter(s => this.normalizeStage(s.fundingStage || '') === targetNorm);
    }

    return list;
  }

  private normalizeStage(stage: string): string {
    const raw = stage.trim().toUpperCase().replace(/[\s-]+/g, '_');
    if (raw.includes('PRE_SEED')) return 'PRE_SEED';
    if (raw.includes('PRE_SERIES_A')) return 'PRE_SERIES_A';
    if (raw.includes('SERIES_A')) return 'SERIES_A';
    if (raw.includes('SERIES_B')) return 'SERIES_B';
    if (raw.includes('SEED')) return 'SEED';
    return raw;
  }

  openDetailModal(startup: Startup): void {
    this.selectedStartupForDetails = startup;
  }

  openPitchFromDetails(startup: Startup): void {
    this.selectedStartupForDetails = null;
    this.openMeetingModal(startup);
  }

  openIdeaMeetingModal(idea: StartupIdea): void {
    this.activeIdeaForMeeting = idea;
    this.activeStartupForMeeting = null;
    this.meetingFormError.set(null);
    this.meetingSuccessMessage.set(null);
    this.meetingErrorMessage.set(null);
    this.minMeetingDateTime = new Date().toISOString().slice(0, 16);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(15, 0, 0, 0);
    this.meetingDateTime = tomorrow.toISOString().slice(0, 16);
  }

  openMeetingModal(startup: Startup): void {
    this.activeStartupForMeeting = startup;
    this.activeIdeaForMeeting = null;
    this.meetingFormError.set(null);
    this.meetingSuccessMessage.set(null);
    this.meetingErrorMessage.set(null);
    this.minMeetingDateTime = new Date().toISOString().slice(0, 16);
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(15, 0, 0, 0);
    this.meetingDateTime = tomorrow.toISOString().slice(0, 16);
  }

  activeMeetingTitle(): string {
    return this.activeIdeaForMeeting?.startupName || this.activeStartupForMeeting?.name || 'Venture';
  }

  closeMeetingModal(): void {
    this.activeStartupForMeeting = null;
    this.activeIdeaForMeeting = null;
    this.meetingFormError.set(null);
    this.meetingSuccessMessage.set(null);
    this.meetingErrorMessage.set(null);
  }

  submitMeetingRequest(): void {
    this.meetingFormError.set(null);
    this.meetingErrorMessage.set(null);
    if (!this.activeStartupForMeeting && !this.activeIdeaForMeeting) return;
    if (!this.meetingDateTime) {
      this.meetingFormError.set('Please select a preferred date and time.');
      return;
    }
    if (new Date(this.meetingDateTime).getTime() <= Date.now()) {
      this.meetingFormError.set('Preferred date and time must be in the future.');
      return;
    }
    this.isSubmittingMeeting.set(true);

    const isoTime = this.meetingDateTime.length === 16 ? `${this.meetingDateTime}:00` : this.meetingDateTime;
    const hostId = this.activeIdeaForMeeting?.founderId ?? this.activeStartupForMeeting?.founderId;
    const startupId = this.activeIdeaForMeeting ? (this.activeIdeaForMeeting.startupId || undefined) : this.activeStartupForMeeting?.id;
    const title = this.activeIdeaForMeeting
      ? `Startup Idea Discussion — ${this.activeIdeaForMeeting.startupName}`
      : `Investor Discussion — ${this.activeStartupForMeeting?.name}`;

    this.appointmentService.createAppointment({
      hostUserId: hostId,
      recipientId: hostId,
      startupId,
      title,
      startTime: isoTime,
      scheduledTime: isoTime,
      durationMinutes: this.meetingDuration,
      appointmentType: 'PITCH_MEETING',
      meetingType: 'PITCH_MEETING',
      notes: this.meetingNotes || 'Investor meeting requested from Explore Startups'
    }).subscribe({
      next: () => {
        this.isSubmittingMeeting.set(false);
        this.meetingSuccessMessage.set('Meeting requested successfully! Track it under Meetings.');
        setTimeout(() => this.closeMeetingModal(), 1400);
      },
      error: (err) => {
        this.isSubmittingMeeting.set(false);
        this.meetingErrorMessage.set(err.error?.message || 'Unable to submit meeting request. Please check your date and try again.');
      }
    });
  }
}
