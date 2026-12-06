import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpEventType } from '@angular/common/http';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { StartupService } from '../../../core/services/startup.service';
import { PitchRequestService } from '../../../core/services/pitch-request.service';
import { Startup, StartupDocument, PitchDeckAuditLog } from '../../../core/models/startup.models';
import { PitchRequest } from '../../../core/models/pitch-request.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-founder-pitch-deck',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, IstDatePipe],
  template: `
    <div class="founder-pitch-desk-page">
      <!-- Page Header -->
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Data Room &amp; Diligence</div>
          <h1 class="vb-page-title">Pitch Desk &amp; Deal Flow Room</h1>
          <p class="vb-page-subtitle">
            Manage confidential PDF pitch decks, approve investor diligence requests, and audit document access
          </p>
        </div>
        <div class="d-flex flex-wrap align-items-center gap-2">
          <div class="vb-segmented">
            <button
              type="button"
              class="btn btn-sm"
              [class.active]="activeTab === 'deck'"
              (click)="activeTab = 'deck'">
              Active Presentation
            </button>
            <button
              type="button"
              class="btn btn-sm"
              [class.active]="activeTab === 'requests'"
              (click)="activeTab = 'requests'">
              Pitch Requests ({{ pitchRequests().length }})
            </button>
          </div>
          <a routerLink="/founder/fundraising" class="btn btn-pill-subtle btn-sm">
            Fundraising Terms
          </a>
        </div>
      </div>

      @if (actionFeedback()) {
        <div class="alert border rounded-3 py-2 px-3 mb-4 small d-flex justify-content-between align-items-center"
             [ngClass]="actionFeedback()!.type === 'error' ? 'alert-danger' : 'alert-success'">
          <span>{{ actionFeedback()!.text }}</span>
          <button type="button" class="btn-close btn-sm" (click)="actionFeedback.set(null)"></button>
        </div>
      }

      <!-- KPI Summary Cards -->
      <div class="row g-3 mb-4">
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3 h-100">
            <span class="text-muted small fw-medium">Total Requests</span>
            <h3 class="fw-bold text-navy mb-0 mt-1 tabular-nums">{{ pitchRequests().length }}</h3>
            <span class="text-muted" style="font-size: 0.72rem;">Deal opportunities</span>
          </div>
        </div>
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3 h-100">
            <span class="text-muted small fw-medium">Pending Review</span>
            <h3 class="fw-bold text-warning-emphasis mb-0 mt-1 tabular-nums">{{ countByStatus('PENDING') }}</h3>
            <span class="text-muted" style="font-size: 0.72rem;">Awaiting response</span>
          </div>
        </div>
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3 h-100">
            <span class="text-muted small fw-medium">Accepted / Pitched</span>
            <h3 class="fw-bold text-success mb-0 mt-1 tabular-nums">{{ countByStatus('ACCEPTED') + countByStatus('COMPLETED') }}</h3>
            <span class="text-muted" style="font-size: 0.72rem;">Approved investor access</span>
          </div>
        </div>
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3 h-100">
            <span class="text-muted small fw-medium">Pitch Deck Versions</span>
            <h3 class="fw-bold text-gold mb-0 mt-1 tabular-nums">{{ pitchDecks().length }}</h3>
            <span class="text-muted" style="font-size: 0.72rem;">{{ activeDeck() ? 'Active: v' + (activeDeck()?.versionNumber || 1) : 'No active deck' }}</span>
          </div>
        </div>
      </div>

      @if (activeTab === 'requests') {
        <!-- PITCH REQUESTS DESK -->
        <div class="vb-surface p-4 mb-4">
          <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-4">
            <div class="d-flex align-items-center gap-2">
              <h5 class="fw-semibold text-navy mb-0">Incoming Investor Pitch Requests</h5>
              <span class="badge bg-subtle text-navy border rounded-pill font-mono">{{ filteredRequests().length }} Deals</span>
            </div>

            <div class="d-flex flex-wrap gap-2">
              <input
                type="text"
                class="form-control form-control-sm px-3"
                style="width: 220px;"
                placeholder="Search investor, fund, startup..."
                [(ngModel)]="searchQuery"
                (ngModelChange)="applyFilter()" />

              <select class="form-select form-select-sm" style="width: 150px;" [(ngModel)]="statusFilter" (ngModelChange)="applyFilter()">
                <option value="ALL">All Statuses</option>
                <option value="PENDING">Pending</option>
                <option value="ACCEPTED">Accepted</option>
                <option value="COMPLETED">Completed</option>
                <option value="REVOKED">Revoked</option>
                <option value="REJECTED">Rejected</option>
              </select>
            </div>
          </div>

          @if (isLoading()) {
            <div class="py-3">
              @for (i of [1,2,3]; track i) {
                <div class="vb-skeleton mb-2" style="height: 52px;"></div>
              }
            </div>
          } @else if (filteredRequests().length === 0) {
            <div class="vb-empty-state border-0">
              <div class="vb-empty-icon mb-2">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
              </div>
              <h5 class="fw-semibold text-navy mb-1">No pitch requests found</h5>
              <p class="text-slate small mb-0">When accredited venture funds request pitch sessions, they will be listed here.</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0 small">
                <thead class="table-light">
                  <tr>
                    <th>Investor &amp; Firm</th>
                    <th>Target Startup</th>
                    <th>Target Ticket Size</th>
                    <th>Requested Date (IST)</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (req of filteredRequests(); track req.id) {
                    <tr>
                      <td>
                        <div class="d-flex align-items-center gap-2">
                          <div class="user-avatar-sm d-flex align-items-center justify-content-center fw-bold text-navy">
                            {{ req.investorName.slice(0, 2).toUpperCase() }}
                          </div>
                          <div>
                            <div class="fw-bold text-navy">{{ req.investorName }}</div>
                            <div class="text-muted" style="font-size: 0.72rem;">{{ req.investorFirm || 'Angel Investor' }} • {{ req.investorLocation || 'India' }}</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <span class="fw-semibold text-navy">{{ req.startupName }}</span>
                      </td>
                      <td>
                        <span class="badge bg-light text-navy border font-monospace">{{ req.investmentRange || '₹50 Lakhs - ₹2 Crores' }}</span>
                      </td>
                      <td>
                        <span class="text-slate">{{ req.preferredDate ? (req.preferredDate | istDate:'datetime') : 'Flexible Date' }}</span>
                      </td>
                      <td>
                        <span class="status-badge" [ngClass]="getStatusBadgeClass(req.status)">
                          {{ req.status }}
                        </span>
                      </td>
                      <td>
                        <div class="d-flex align-items-center gap-2">
                          <button type="button" class="btn btn-outline-navy btn-sm py-1 px-3 rounded-pill" (click)="openDetailsModal(req)">
                            View Profile
                          </button>

                          @if (req.status === 'PENDING') {
                            <button type="button" class="btn btn-gold btn-sm py-1 px-3 rounded-pill" (click)="openAcceptModal(req)">
                              Accept
                            </button>
                            <button type="button" class="btn btn-outline-danger btn-sm py-1 px-2 rounded-pill" (click)="openRejectModal(req)">
                              Decline
                            </button>
                          } @else if (req.status === 'ACCEPTED' || req.status === 'COMPLETED') {
                            @if (req.meetingLink && req.status === 'ACCEPTED') {
                              <a [href]="req.meetingLink" target="_blank" rel="noopener noreferrer" class="btn btn-outline-primary btn-sm py-1 px-2 rounded-pill">
                                Join Meet ↗
                              </a>
                            }
                            <button type="button" class="btn btn-outline-danger btn-sm py-1 px-2 rounded-pill" (click)="openRevokeModal(req)">
                              Revoke Access
                            </button>
                          }
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      @if (activeTab === 'deck') {
        <!-- Startup Switcher & Upload Header -->
        @if (startups().length === 0) {
          <div class="vb-surface vb-empty-state">
            <div class="vb-empty-icon mb-2">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
            </div>
            <h5 class="fw-semibold text-navy mb-1">Register a Startup First</h5>
            <p class="text-slate small mb-3">Create a startup entity under My Startups before uploading an investor pitch deck.</p>
            <a routerLink="/founder/startups" class="btn btn-gold btn-sm mx-auto">Go to My Startups</a>
          </div>
        } @else {
          <div class="vb-surface p-3 mb-4 d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
            <div class="d-flex align-items-center gap-2 flex-wrap">
              <label class="small fw-semibold text-navy mb-0" for="deck-startup-select">Startup Presentation Vault:</label>
              <select
                id="deck-startup-select"
                class="form-select form-select-sm px-3"
                style="width: 260px;"
                [ngModel]="activeStartup()?.id"
                (ngModelChange)="onSelectStartup($event)">
                @for (s of startups(); track s.id) {
                  <option [ngValue]="s.id">{{ s.name }} ({{ s.status || 'ACTIVE' }})</option>
                }
              </select>
            </div>
            <div class="d-flex flex-wrap gap-2">
              <button type="button" class="btn btn-gold btn-sm fw-semibold" (click)="openUploadModal(false)">
                + Upload New Pitch Deck
              </button>
              @if (activeDeck()) {
                <button type="button" class="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-1" (click)="openUploadModal(true)">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
                  Replace Active Deck
                </button>
              }
            </div>
          </div>

          <!-- PITCH DECK & DILIGENCE VAULT SECTION -->
          <div class="row g-4 mb-4">
            <!-- Active Presentation Deck -->
            <div class="col-lg-8">
              <div class="vb-surface p-4 h-100">
                <div class="d-flex justify-content-between align-items-center mb-3">
                  <h5 class="fw-semibold text-navy mb-0">Active Investor Presentation</h5>
                  @if (activeDeck(); as deck) {
                    <span class="status-badge status-verified font-mono">
                      v{{ deck.versionNumber || 1 }} • {{ deck.isPrivate === false ? 'Public' : 'Private (Approved Investors)' }}
                    </span>
                  } @else {
                    <span class="status-badge status-pending">No Active Deck</span>
                  }
                </div>

                @if (isLoadingDecks()) {
                  <div class="py-4">
                    <div class="vb-skeleton" style="height: 220px;"></div>
                  </div>
                } @else if (activeDeck(); as deck) {
                  <div class="p-4 p-md-5 text-center vb-subtle-card rounded-3 border mb-4">
                    <div class="vb-empty-icon mx-auto mb-3">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                    </div>
                    <h4 class="font-serif fw-bold text-navy mb-1">{{ deck.title }}</h4>
                    @if (deck.description) {
                      <p class="text-slate small mb-2 mx-auto" style="max-width: 540px;">{{ deck.description }}</p>
                    }
                    <div class="d-flex flex-wrap justify-content-center gap-3 small text-muted mb-3 font-mono">
                      <span>{{ deck.originalFilename || 'pitch-deck.pdf' }}</span>
                      <span>{{ formatBytes(deck.fileSize) }}</span>
                      <span>Uploaded {{ (deck.updatedAt || deck.createdAt) | istDate:'datetime' }}</span>
                    </div>

                    <div class="d-flex flex-wrap justify-content-center gap-2">
                      <button type="button" class="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-1" (click)="previewDeck(deck)">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                        Preview PDF
                      </button>
                      <button type="button" class="btn btn-gold btn-sm d-inline-flex align-items-center gap-1" (click)="downloadDeck(deck)">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                        Download PDF
                      </button>
                      <button type="button" class="btn btn-outline-navy btn-sm" (click)="openEditModal(deck)">
                        Edit Details
                      </button>
                      <button type="button" class="btn btn-outline-navy btn-sm" (click)="openUploadModal(true)">
                        Replace PDF
                      </button>
                      <button type="button" class="btn btn-outline-danger btn-sm" (click)="confirmArchiveOrDelete(deck, false)">
                        Archive
                      </button>
                    </div>
                  </div>

                  <!-- Version History -->
                  <h6 class="fw-bold text-navy small text-uppercase mb-2" style="letter-spacing: 0.04em;">
                    Presentation Versions ({{ pitchDecks().length }})
                  </h6>
                  <div class="table-responsive">
                    <table class="table table-sm align-middle small mb-0">
                      <thead class="bg-light">
                        <tr>
                          <th>Version</th>
                          <th>Title &amp; File</th>
                          <th>Size</th>
                          <th>Uploaded (IST)</th>
                          <th>Status</th>
                          <th class="text-end">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (v of pitchDecks(); track v.id) {
                          <tr>
                            <td class="fw-bold font-monospace">v{{ v.versionNumber || 1 }}</td>
                            <td>
                              <div class="fw-semibold text-navy">{{ v.title }}</div>
                              <small class="text-muted">{{ v.originalFilename || 'pitch-deck.pdf' }}</small>
                            </td>
                            <td>{{ formatBytes(v.fileSize) }}</td>
                            <td class="text-slate">{{ v.createdAt | istDate:'date' }}</td>
                            <td>
                              <span class="badge rounded-pill" [ngClass]="v.isActive ? 'bg-success-subtle text-success' : 'bg-secondary-subtle text-secondary'">
                                {{ v.isActive ? 'Active' : 'Archived' }}
                              </span>
                            </td>
                            <td class="text-end">
                              <div class="d-inline-flex gap-1">
                                <button type="button" class="btn btn-outline-navy btn-sm py-0 px-2 rounded-pill" (click)="previewDeck(v)">Preview</button>
                                <button type="button" class="btn btn-outline-secondary btn-sm py-0 px-2 rounded-pill" (click)="downloadDeck(v)">Download</button>
                                @if (!v.isActive) {
                                  <button type="button" class="btn btn-outline-success btn-sm py-0 px-2 rounded-pill" (click)="setActiveVersion(v)">Set Active</button>
                                }
                                <button type="button" class="btn btn-outline-danger btn-sm py-0 px-2 rounded-pill" (click)="confirmArchiveOrDelete(v, true)">Delete</button>
                              </div>
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                } @else {
                  <div class="p-5 text-center bg-light rounded-4 border">
                    <div class="display-4 text-gold mb-2">📤</div>
                    <h5 class="fw-bold text-navy mb-1">No Investor Pitch Deck Uploaded Yet</h5>
                    <p class="text-slate small mb-3">
                      Upload a confidential PDF pitch deck for <strong>{{ activeStartup()?.name }}</strong>. Only you and approved investors can preview or download it.
                    </p>
                    <button type="button" class="btn btn-gold btn-sm rounded-pill px-4 fw-semibold" (click)="openUploadModal(false)">
                      + Upload PDF Pitch Deck
                    </button>
                  </div>

                  @if (archivedDecks().length > 0) {
                    <div class="mt-4">
                      <h6 class="fw-bold text-navy small mb-2">Archived Versions ({{ archivedDecks().length }})</h6>
                      <div class="d-flex flex-column gap-2">
                        @for (v of archivedDecks(); track v.id) {
                          <div class="p-2 px-3 border rounded-3 d-flex justify-content-between align-items-center small">
                            <span><strong>v{{ v.versionNumber }}</strong> • {{ v.title }} ({{ formatBytes(v.fileSize) }})</span>
                            <div class="d-flex gap-2">
                              <button type="button" class="btn btn-outline-success btn-sm py-0 px-2 rounded-pill" (click)="setActiveVersion(v)">Restore Active</button>
                              <button type="button" class="btn btn-outline-danger btn-sm py-0 px-2 rounded-pill" (click)="confirmArchiveOrDelete(v, true)">Delete</button>
                            </div>
                          </div>
                        }
                      </div>
                    </div>
                  }
                }
              </div>
            </div>

            <!-- Diligence Vault (Real Statutory Documents) -->
            <div class="col-lg-4">
              <div class="vb-surface p-4 h-100">
                <h5 class="fw-semibold text-navy mb-3">Deal Room Diligence Vault</h5>
                @if (statutoryDocuments().length === 0) {
                  <div class="p-3 border rounded-3 vb-subtle-card small text-slate mb-3">
                    No statutory documents uploaded yet. Submit MCA CIN, PAN, and Incorporation documents under
                    <a routerLink="/founder/verification" class="text-gold fw-semibold">Startup Verification</a>.
                  </div>
                } @else {
                  <div class="d-flex flex-column gap-2 small mb-3">
                    @for (doc of statutoryDocuments(); track doc.filePath) {
                      <div class="p-3 border rounded-3 vb-subtle-card d-flex justify-content-between align-items-center gap-2">
                        <div class="min-w-0">
                          <div class="fw-semibold text-navy text-truncate">{{ doc.title }}</div>
                          <span class="text-muted" style="font-size: 0.72rem;">{{ doc.documentType.replace('_', ' ') }}</span>
                        </div>
                        <span class="status-badge" [ngClass]="doc.status === 'VERIFIED' ? 'status-verified' : 'status-pending'">
                          {{ doc.status || 'PENDING' }}
                        </span>
                      </div>
                    }
                  </div>
                }
                <div class="p-3 rounded-3 border vb-subtle-card small text-slate mt-auto">
                  <strong>Security Notice:</strong> Private pitch decks are stored outside public static directories
                  @if (activeDeck()?.storageProvider === 'SUPABASE') {
                    (Supabase Private Bucket: <code>{{ activeDeck()?.storageBucket || 'venturebridge-pitch-decks' }}</code>)
                  }
                  and streamed only to the Founder owner, SuperAdmin, or investors with an active <strong>ACCEPTED</strong> pitch request.
                </div>
              </div>
            </div>
          </div>

          <!-- Document Access & Audit History -->
          <div class="vb-surface p-4 mb-4">
            <div class="d-flex justify-content-between align-items-center mb-3">
              <div>
                <h5 class="fw-bold text-navy mb-0">Document Access &amp; Security Audit History</h5>
                <small class="text-slate">Immutable log of uploads, previews, downloads, approvals, revocations, and blocked access attempts</small>
              </div>
              <button type="button" class="btn btn-outline-navy btn-sm rounded-pill px-3" (click)="loadAuditLogs(activeStartup()!.id)">
                Refresh Log
              </button>
            </div>
            @if (auditLogs().length === 0) {
              <div class="text-muted small py-3">No pitch deck audit events recorded for this startup yet.</div>
            } @else {
              <div class="table-responsive">
                <table class="table table-sm align-middle mb-0 small">
                  <thead>
                    <tr class="text-muted">
                      <th>Time (IST)</th>
                      <th>Actor</th>
                      <th>Role</th>
                      <th>Action</th>
                      <th>Outcome</th>
                      <th>Details</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (log of auditLogs(); track log.id) {
                      <tr>
                        <td class="text-nowrap">{{ log.createdAt | istDate:'datetime' }}</td>
                        <td>
                          <div class="fw-semibold text-navy">{{ log.actorName }}</div>
                          <div class="text-muted" style="font-size: 0.7rem;">{{ log.actorEmail }}</div>
                        </td>
                        <td><span class="badge bg-light text-navy border">{{ log.actorRole.replace('ROLE_', '') }}</span></td>
                        <td class="font-monospace fw-semibold">{{ log.action }}</td>
                        <td>
                          <span class="status-badge" [ngClass]="log.outcome === 'ALLOWED' ? 'status-accepted' : 'status-rejected'">
                            {{ log.outcome }}
                          </span>
                        </td>
                        <td class="text-slate">{{ log.details || '—' }}</td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          </div>
        }
      }

      <!-- Upload / Replace Pitch Deck Modal -->
      @if (showUploadModal) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 560px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-navy mb-0">
                {{ replaceActiveOnUpload ? 'Replace Active Pitch Deck (New Version)' : 'Upload New Investor Pitch Deck' }}
              </h5>
              <button type="button" class="btn-close" (click)="closeUploadModal()"></button>
            </div>

            @if (uploadError()) {
              <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3">{{ uploadError() }}</div>
            }

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy" for="deck-title">
                Presentation Title <span class="text-danger">*</span>
              </label>
              <input
                id="deck-title"
                type="text"
                class="form-control"
                [(ngModel)]="uploadTitle"
                placeholder="e.g. Series A Investor Presentation Q4 2026" />
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy" for="deck-desc">Description / Highlights</label>
              <textarea
                id="deck-desc"
                rows="2"
                class="form-control"
                [(ngModel)]="uploadDescription"
                placeholder="Summary of round metrics, ARR traction, and use of funds..."></textarea>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy" for="deck-file">
                PDF Presentation File <span class="text-danger">*</span> <span class="text-muted">(Max 20 MB, .pdf only)</span>
              </label>
              <input
                id="deck-file"
                type="file"
                class="form-control"
                accept="application/pdf,.pdf"
                (change)="onDeckFileSelected($event)" />
              @if (selectedUploadFile) {
                <div class="small text-success mt-1">✓ Selected: {{ selectedUploadFile.name }} ({{ formatBytes(selectedUploadFile.size) }})</div>
              }
            </div>

            <div class="form-check mb-3 small">
              <input id="replace-active-check" type="checkbox" class="form-check-input" [(ngModel)]="replaceActiveOnUpload" />
              <label class="form-check-label text-navy" for="replace-active-check">
                Set as latest active presentation (archives previous active version)
              </label>
            </div>

            @if (isUploading()) {
              <div class="mb-3">
                <div class="d-flex justify-content-between small mb-1">
                  <span class="text-navy fw-semibold">Uploading PDF...</span>
                  <span class="text-gold fw-bold">{{ uploadProgress() }}%</span>
                </div>
                <div class="progress" style="height: 8px;">
                  <div class="progress-bar bg-warning" role="progressbar" [style.width.%]="uploadProgress()"></div>
                </div>
              </div>
            }

            <div class="d-flex justify-content-end gap-2 pt-3 border-top">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" [disabled]="isUploading()" (click)="closeUploadModal()">Cancel</button>
              <button
                type="button"
                class="btn btn-gold py-2 px-4"
                [disabled]="isUploading() || !selectedUploadFile || !uploadTitle.trim()"
                (click)="submitPitchDeckUpload()">
                {{ isUploading() ? 'Uploading...' : 'Upload PDF Deck' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Edit Pitch Deck Metadata Modal -->
      @if (editingDeck) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 520px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-navy mb-0">Edit Presentation Details (v{{ editingDeck.versionNumber || 1 }})</h5>
              <button type="button" class="btn-close" (click)="editingDeck = null"></button>
            </div>

            @if (editError()) {
              <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3">{{ editError() }}</div>
            }

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Title <span class="text-danger">*</span></label>
              <input type="text" class="form-control" [(ngModel)]="editTitle" />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Description</label>
              <textarea rows="3" class="form-control" [(ngModel)]="editDescription"></textarea>
            </div>
            <div class="form-check mb-3 small">
              <input id="edit-private-check" type="checkbox" class="form-check-input" [(ngModel)]="editIsPrivate" />
              <label class="form-check-label text-navy" for="edit-private-check">
                Restrict to approved investors only (Private Deal Room)
              </label>
            </div>

            <div class="d-flex justify-content-end gap-2 pt-3 border-top">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="editingDeck = null">Cancel</button>
              <button type="button" class="btn btn-gold py-2 px-4" [disabled]="isSavingEdit() || !editTitle.trim()" (click)="saveDeckMetadata()">
                {{ isSavingEdit() ? 'Saving...' : 'Save Changes' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Confirmation Modal for Archive / Delete -->
      @if (pendingDeckAction(); as act) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 460px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold mb-0" [ngClass]="act.permanent ? 'text-danger' : 'text-navy'">
                {{ act.permanent ? 'Delete Pitch Deck Version?' : 'Archive Active Presentation?' }}
              </h5>
              <button type="button" class="btn-close" (click)="pendingDeckAction.set(null)"></button>
            </div>
            <p class="small text-slate mb-3">
              @if (act.permanent) {
                Permanently remove <strong>{{ act.deck.title }}</strong> (v{{ act.deck.versionNumber || 1 }}) from storage and database?
              } @else {
                Archive <strong>{{ act.deck.title }}</strong> (v{{ act.deck.versionNumber || 1 }})? It will remain in version history and can be restored anytime.
              }
            </p>
            <div class="d-flex justify-content-end gap-2">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="pendingDeckAction.set(null)">Cancel</button>
              <button
                type="button"
                class="btn rounded-pill px-4"
                [ngClass]="act.permanent ? 'btn-danger' : 'btn-warning text-dark'"
                (click)="executeDeckAction()">
                {{ act.permanent ? 'Delete Permanently' : 'Archive Version' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Real PDF Preview Modal -->
      @if (previewingDeck()) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 920px; width: 95%;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <div>
                <h5 class="fw-bold text-navy mb-0">{{ previewingDeck()?.title }} (v{{ previewingDeck()?.versionNumber || 1 }})</h5>
                <small class="text-muted">{{ previewingDeck()?.originalFilename || 'pitch-deck.pdf' }}</small>
              </div>
              <div class="d-flex gap-2">
                <button type="button" class="btn btn-gold btn-sm rounded-pill px-3" (click)="downloadDeck(previewingDeck()!)">
                  📥 Download PDF
                </button>
                <button type="button" class="btn-close" (click)="closePreview()"></button>
              </div>
            </div>

            @if (isLoadingPreview()) {
              <div class="text-center py-5">
                <div class="spinner-border text-gold" role="status"></div>
                <div class="small text-slate mt-2">Loading PDF preview...</div>
              </div>
            } @else if (previewPdfUrl()) {
              <iframe [src]="previewPdfUrl()!" title="Pitch Deck PDF Preview" class="w-100 rounded-3 border" style="height: 540px;"></iframe>
            } @else {
              <div class="alert alert-danger small">Unable to preview PDF document.</div>
            }
          </div>
        </div>
      }

      <!-- Investor Profile / Pitch Details Modal -->
      @if (selectedRequestForDetails) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-navy mb-0">Investor Profile &amp; Meeting Details</h5>
              <button class="btn-close" (click)="selectedRequestForDetails = null"></button>
            </div>

            <div class="d-flex align-items-center gap-3 mb-4 p-3 bg-light rounded-3">
              <div class="user-avatar-lg d-flex align-items-center justify-content-center fw-bold text-navy fs-4">
                {{ selectedRequestForDetails.investorName.slice(0, 2).toUpperCase() }}
              </div>
              <div>
                <h5 class="fw-bold text-navy mb-0">{{ selectedRequestForDetails.investorName }}</h5>
                <span class="text-gold fw-semibold small">{{ selectedRequestForDetails.investorFirm || 'Accredited Venture Investor' }}</span>
                <div class="text-muted small">{{ selectedRequestForDetails.investorLocation || 'India' }} • {{ selectedRequestForDetails.investorEmail }}</div>
              </div>
            </div>

            <div class="row g-3 mb-3 small">
              <div class="col-md-6">
                <label class="text-muted d-block">Target Investment Ticket</label>
                <span class="fw-bold text-navy fs-6">{{ selectedRequestForDetails.investmentRange || '₹50 Lakhs - ₹2.5 Crores' }}</span>
              </div>
              <div class="col-md-6">
                <label class="text-muted d-block">Preferred Session Date</label>
                <span class="fw-bold text-navy">{{ selectedRequestForDetails.preferredDate ? (selectedRequestForDetails.preferredDate | istDate:'datetime') : 'Flexible' }}</span>
              </div>
              <div class="col-12">
                <label class="text-muted d-block">Investment Thesis / Questions</label>
                <div class="p-3 bg-light rounded-3 mt-1 text-slate">
                  {{ selectedRequestForDetails.notes || 'The investor is interested in discussing product roadmap, ARR growth, and current round terms.' }}
                </div>
              </div>
              @if (selectedRequestForDetails.meetingLink) {
                <div class="col-12">
                  <label class="text-muted d-block">Video Conference Link</label>
                  <a [href]="selectedRequestForDetails.meetingLink" target="_blank" rel="noopener noreferrer" class="fw-semibold text-primary">
                    {{ selectedRequestForDetails.meetingLink }} ↗
                  </a>
                </div>
              }
            </div>

            <div class="d-flex justify-content-end gap-2 pt-3 border-top">
              <button class="btn btn-pill-subtle py-2 px-3" (click)="selectedRequestForDetails = null">Close</button>
              @if (selectedRequestForDetails.status === 'PENDING') {
                <button class="btn btn-gold py-2 px-4" (click)="openAcceptModal(selectedRequestForDetails)">Accept Session</button>
              } @else if (selectedRequestForDetails.status === 'ACCEPTED' || selectedRequestForDetails.status === 'COMPLETED') {
                <button class="btn btn-outline-danger py-2 px-4 rounded-pill" (click)="openRevokeModal(selectedRequestForDetails)">Revoke Pitch Access</button>
              }
            </div>
          </div>
        </div>
      }

      <!-- Accept Pitch Modal -->
      @if (requestToAccept) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 520px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-navy mb-0">Accept Pitch Session</h5>
              <button class="btn-close" (click)="requestToAccept = null"></button>
            </div>
            <p class="text-slate small mb-3">
              Confirm pitch session with <strong>{{ requestToAccept.investorName }}</strong> ({{ requestToAccept.investorFirm }}). Approving also grants access to your startup's private pitch deck.
            </p>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Video Meeting URL (Google Meet / Zoom)</label>
              <input type="url" class="form-control" [(ngModel)]="acceptanceMeetingUrl" placeholder="https://meet.google.com/vb-pitch-demo" />
            </div>
            <div class="d-flex justify-content-end gap-2 pt-3 border-top">
              <button class="btn btn-pill-subtle py-2 px-3" (click)="requestToAccept = null">Cancel</button>
              <button class="btn btn-gold py-2 px-4" (click)="confirmAccept()">Confirm &amp; Send Invite</button>
            </div>
          </div>
        </div>
      }

      <!-- Decline Modal -->
      @if (requestToReject) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 500px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-danger mb-0">Decline Pitch Request</h5>
              <button class="btn-close" (click)="requestToReject = null"></button>
            </div>
            <p class="text-slate small mb-3">
              Send a polite note to <strong>{{ requestToReject.investorName }}</strong> explaining why this round or session cannot be scheduled.
            </p>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Reason / Feedback</label>
              <textarea class="form-control" rows="3" [(ngModel)]="rejectionReason"></textarea>
            </div>
            <div class="d-flex justify-content-end gap-2 pt-3 border-top">
              <button class="btn btn-pill-subtle py-2 px-3" (click)="requestToReject = null">Cancel</button>
              <button class="btn btn-outline-danger py-2 px-4 rounded-pill" (click)="confirmReject()">Decline Request</button>
            </div>
          </div>
        </div>
      }

      <!-- Revoke Investor Access Modal -->
      @if (requestToRevoke) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 500px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-danger mb-0">Revoke Investor Pitch Deck Access</h5>
              <button class="btn-close" (click)="requestToRevoke = null"></button>
            </div>
            <p class="text-slate small mb-3">
              Revoking access will immediately block <strong>{{ requestToRevoke.investorName }}</strong> from previewing or downloading private pitch decks for <strong>{{ requestToRevoke.startupName }}</strong>. Audit history will remain preserved.
            </p>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Revocation Reason (Optional)</label>
              <textarea class="form-control" rows="2" [(ngModel)]="revocationReason" placeholder="e.g. Round closed or NDA expired"></textarea>
            </div>
            <div class="d-flex justify-content-end gap-2 pt-3 border-top">
              <button class="btn btn-pill-subtle py-2 px-3" (click)="requestToRevoke = null">Cancel</button>
              <button class="btn btn-danger rounded-pill py-2 px-4" (click)="confirmRevoke()">Revoke Access Now</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .user-avatar-sm {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background-color: var(--color-bg-secondary);
      border: 1px solid var(--border-light);
      font-size: 0.78rem;
    }
    .user-avatar-lg {
      width: 52px;
      height: 52px;
      border-radius: 50%;
      background-color: var(--color-bg-secondary);
      border: 1.5px solid var(--border-light);
    }
  `]
})
export class FounderPitchDeckComponent implements OnInit, OnDestroy {
  private startupService = inject(StartupService);
  private pitchRequestService = inject(PitchRequestService);
  private sanitizer = inject(DomSanitizer);

  activeTab: 'requests' | 'deck' = 'deck';
  startups = signal<Startup[]>([]);
  activeStartup = signal<Startup | null>(null);
  pitchDecks = signal<StartupDocument[]>([]);
  auditLogs = signal<PitchDeckAuditLog[]>([]);
  isLoadingDecks = signal(false);

  pitchRequests = signal<PitchRequest[]>([]);
  filteredRequests = signal<PitchRequest[]>([]);
  isLoading = signal(true);
  actionFeedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  searchQuery = '';
  statusFilter = 'ALL';

  selectedRequestForDetails: PitchRequest | null = null;
  requestToAccept: PitchRequest | null = null;
  requestToReject: PitchRequest | null = null;
  requestToRevoke: PitchRequest | null = null;
  acceptanceMeetingUrl = 'https://meet.google.com/vb-pitch-meeting';
  rejectionReason = '';
  revocationReason = '';

  // Upload / Replace modal state
  showUploadModal = false;
  uploadTitle = '';
  uploadDescription = '';
  replaceActiveOnUpload = true;
  selectedUploadFile: File | null = null;
  isUploading = signal(false);
  uploadProgress = signal(0);
  uploadError = signal<string | null>(null);

  // Edit metadata modal state
  editingDeck: StartupDocument | null = null;
  editTitle = '';
  editDescription = '';
  editIsPrivate = true;
  isSavingEdit = signal(false);
  editError = signal<string | null>(null);

  // Archive / Delete confirmation
  pendingDeckAction = signal<{ deck: StartupDocument; permanent: boolean } | null>(null);

  // Real PDF Preview modal
  previewingDeck = signal<StartupDocument | null>(null);
  isLoadingPreview = signal(false);
  previewPdfUrl = signal<SafeResourceUrl | null>(null);
  private currentObjectUrl: string | null = null;

  activeDeck = computed(() => this.pitchDecks().find(d => d.isActive !== false) || null);
  archivedDecks = computed(() => this.pitchDecks().filter(d => d.isActive === false));
  statutoryDocuments = computed(() =>
    (this.activeStartup()?.documents || []).filter(d => d.documentType !== 'PITCH_DECK')
  );

  ngOnInit(): void {
    this.loadData();
  }

  ngOnDestroy(): void {
    this.revokeObjectUrl();
  }

  loadData(): void {
    this.isLoading.set(true);
    this.startupService.getMyStartups().subscribe({
      next: (res) => {
        if (res.success && res.data && res.data.length > 0) {
          this.startups.set(res.data);
          const current = this.activeStartup();
          const chosen = current ? (res.data.find(s => s.id === current.id) || res.data[0]) : res.data[0];
          this.activeStartup.set(chosen);
          this.loadPitchDecks(chosen.id);
        } else {
          this.startups.set([]);
          this.activeStartup.set(null);
          this.pitchDecks.set([]);
        }
      }
    });

    this.pitchRequestService.getFounderPitchRequests().subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          this.pitchRequests.set(res.data);
          this.applyFilter();
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  onSelectStartup(startupId: number): void {
    const found = this.startups().find(s => s.id === startupId) || null;
    this.activeStartup.set(found);
    if (found) {
      this.loadPitchDecks(found.id);
    }
  }

  loadPitchDecks(startupId: number): void {
    this.isLoadingDecks.set(true);
    this.startupService.getFounderPitchDecks(startupId).subscribe({
      next: (res) => {
        this.isLoadingDecks.set(false);
        if (res.success && res.data) {
          this.pitchDecks.set(res.data);
        }
      },
      error: () => this.isLoadingDecks.set(false)
    });
    this.loadAuditLogs(startupId);
  }

  loadAuditLogs(startupId: number): void {
    this.startupService.getPitchDeckAuditLogs(startupId).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.auditLogs.set(res.data);
        }
      }
    });
  }

  openUploadModal(replace: boolean): void {
    const startup = this.activeStartup();
    if (!startup) return;
    this.replaceActiveOnUpload = replace;
    this.uploadTitle = replace && this.activeDeck()
      ? this.activeDeck()!.title
      : `${startup.name} – Investor Presentation`;
    this.uploadDescription = replace && this.activeDeck()?.description ? (this.activeDeck()?.description || '') : '';
    this.selectedUploadFile = null;
    this.uploadProgress.set(0);
    this.uploadError.set(null);
    this.showUploadModal = true;
  }

  closeUploadModal(): void {
    this.showUploadModal = false;
    this.selectedUploadFile = null;
    this.uploadError.set(null);
  }

  onDeckFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.uploadError.set(null);
    if (!file) {
      this.selectedUploadFile = null;
      return;
    }
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      this.uploadError.set('Only PDF files (.pdf) are supported for investor pitch decks.');
      input.value = '';
      this.selectedUploadFile = null;
      return;
    }
    if (file.size > 20 * 1024 * 1024) {
      this.uploadError.set('File size must not exceed 20 MB.');
      input.value = '';
      this.selectedUploadFile = null;
      return;
    }
    this.selectedUploadFile = file;
  }

  submitPitchDeckUpload(): void {
    const startup = this.activeStartup();
    if (!startup || !this.selectedUploadFile || !this.uploadTitle.trim()) return;

    this.isUploading.set(true);
    this.uploadProgress.set(10);
    this.uploadError.set(null);

    this.startupService.uploadPitchDeck(
      startup.id,
      this.selectedUploadFile,
      this.uploadTitle.trim(),
      this.uploadDescription.trim(),
      this.replaceActiveOnUpload
    ).subscribe({
      next: (event) => {
        if (event.type === HttpEventType.UploadProgress && event.total) {
          this.uploadProgress.set(Math.round((100 * event.loaded) / event.total));
        } else if (event.type === HttpEventType.Response) {
          this.isUploading.set(false);
          this.uploadProgress.set(100);
          this.closeUploadModal();
          this.actionFeedback.set({
            type: 'success',
            text: event.body?.message || 'Pitch deck uploaded and saved successfully.'
          });
          this.loadPitchDecks(startup.id);
        }
      },
      error: (err) => {
        this.isUploading.set(false);
        this.uploadProgress.set(0);
        this.uploadError.set(err?.error?.message || 'Failed to upload pitch deck PDF.');
      }
    });
  }

  openEditModal(deck: StartupDocument): void {
    this.editingDeck = deck;
    this.editTitle = deck.title;
    this.editDescription = deck.description || '';
    this.editIsPrivate = deck.isPrivate !== false;
    this.editError.set(null);
  }

  saveDeckMetadata(): void {
    const startup = this.activeStartup();
    if (!startup || !this.editingDeck?.id || !this.editTitle.trim()) return;
    this.isSavingEdit.set(true);
    this.editError.set(null);

    this.startupService.updatePitchDeck(startup.id, this.editingDeck.id, {
      title: this.editTitle.trim(),
      description: this.editDescription.trim(),
      isPrivate: this.editIsPrivate
    }).subscribe({
      next: () => {
        this.isSavingEdit.set(false);
        this.editingDeck = null;
        this.actionFeedback.set({ type: 'success', text: 'Presentation details updated.' });
        this.loadPitchDecks(startup.id);
      },
      error: (err) => {
        this.isSavingEdit.set(false);
        this.editError.set(err?.error?.message || 'Failed to update presentation details.');
      }
    });
  }

  setActiveVersion(deck: StartupDocument): void {
    const startup = this.activeStartup();
    if (!startup || !deck.id) return;
    this.startupService.activatePitchDeckVersion(startup.id, deck.id).subscribe({
      next: () => {
        this.actionFeedback.set({ type: 'success', text: `Version v${deck.versionNumber || 1} is now the active presentation.` });
        this.loadPitchDecks(startup.id);
      },
      error: (err) => {
        this.actionFeedback.set({ type: 'error', text: err?.error?.message || 'Failed to switch active version.' });
      }
    });
  }

  confirmArchiveOrDelete(deck: StartupDocument, permanent: boolean): void {
    this.pendingDeckAction.set({ deck, permanent });
  }

  executeDeckAction(): void {
    const startup = this.activeStartup();
    const act = this.pendingDeckAction();
    if (!startup || !act?.deck.id) return;

    this.startupService.archiveOrDeletePitchDeck(startup.id, act.deck.id, act.permanent).subscribe({
      next: () => {
        this.pendingDeckAction.set(null);
        this.actionFeedback.set({
          type: 'success',
          text: act.permanent ? 'Pitch deck version deleted permanently.' : 'Presentation archived to version history.'
        });
        this.loadPitchDecks(startup.id);
      },
      error: (err) => {
        this.pendingDeckAction.set(null);
        this.actionFeedback.set({ type: 'error', text: err?.error?.message || 'Operation failed.' });
      }
    });
  }

  previewDeck(deck: StartupDocument): void {
    if (!deck.id) return;
    this.revokeObjectUrl();
    this.previewingDeck.set(deck);
    this.isLoadingPreview.set(true);
    this.previewPdfUrl.set(null);

    this.startupService.fetchPitchDeckBlob(deck.id, false).subscribe({
      next: (blob) => {
        this.isLoadingPreview.set(false);
        this.currentObjectUrl = URL.createObjectURL(blob);
        this.previewPdfUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.currentObjectUrl));
      },
      error: (err) => {
        this.isLoadingPreview.set(false);
        this.actionFeedback.set({ type: 'error', text: err?.error?.message || 'Unable to load PDF preview.' });
        this.previewingDeck.set(null);
      }
    });
  }

  closePreview(): void {
    this.previewingDeck.set(null);
    this.previewPdfUrl.set(null);
    this.revokeObjectUrl();
  }

  downloadDeck(deck: StartupDocument): void {
    if (!deck.id) return;
    this.startupService.fetchPitchDeckBlob(deck.id, true).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = deck.originalFilename || `${deck.title.replace(/\s+/g, '_')}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      },
      error: () => {
        this.actionFeedback.set({ type: 'error', text: 'Failed to download pitch deck PDF.' });
      }
    });
  }

  private revokeObjectUrl(): void {
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
  }

  formatBytes(bytes?: number): string {
    if (!bytes || bytes <= 0) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  }

  applyFilter(): void {
    let list = this.pitchRequests();
    if (this.statusFilter !== 'ALL') {
      list = list.filter(r => r.status === this.statusFilter);
    }
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(r =>
        r.investorName.toLowerCase().includes(q) ||
        (r.investorFirm && r.investorFirm.toLowerCase().includes(q)) ||
        (r.startupName && r.startupName.toLowerCase().includes(q))
      );
    }
    this.filteredRequests.set(list);
  }

  countByStatus(status: string): number {
    return this.pitchRequests().filter(r => r.status === status).length;
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'ACCEPTED':
      case 'COMPLETED': return 'status-accepted';
      case 'PENDING': return 'status-pending';
      case 'REJECTED':
      case 'REVOKED':
      case 'CANCELLED': return 'status-rejected';
      default: return 'status-pending';
    }
  }

  openDetailsModal(req: PitchRequest): void {
    this.selectedRequestForDetails = req;
  }

  openAcceptModal(req: PitchRequest): void {
    this.selectedRequestForDetails = null;
    this.requestToAccept = req;
    this.acceptanceMeetingUrl = 'https://meet.google.com/vb-pitch-' + req.id;
  }

  confirmAccept(): void {
    if (!this.requestToAccept) return;
    this.pitchRequestService.acceptRequest(this.requestToAccept.id, this.acceptanceMeetingUrl).subscribe({
      next: () => {
        this.requestToAccept = null;
        this.actionFeedback.set({ type: 'success', text: 'Pitch request accepted and investor granted deck access.' });
        this.loadData();
      },
      error: (err) => {
        this.actionFeedback.set({ type: 'error', text: err?.error?.message || 'Failed to accept pitch request.' });
      }
    });
  }

  openRejectModal(req: PitchRequest): void {
    this.selectedRequestForDetails = null;
    this.requestToReject = req;
    this.rejectionReason = '';
  }

  confirmReject(): void {
    if (!this.requestToReject) return;
    this.pitchRequestService.rejectRequest(this.requestToReject.id, this.rejectionReason).subscribe({
      next: () => {
        this.requestToReject = null;
        this.loadData();
      },
      error: (err) => {
        this.actionFeedback.set({ type: 'error', text: err?.error?.message || 'Failed to reject pitch request.' });
      }
    });
  }

  openRevokeModal(req: PitchRequest): void {
    this.selectedRequestForDetails = null;
    this.requestToRevoke = req;
    this.revocationReason = '';
  }

  confirmRevoke(): void {
    if (!this.requestToRevoke) return;
    this.pitchRequestService.revokeRequest(this.requestToRevoke.id, this.revocationReason).subscribe({
      next: () => {
        this.requestToRevoke = null;
        this.actionFeedback.set({ type: 'success', text: 'Investor pitch deck access has been immediately revoked.' });
        this.loadData();
      },
      error: (err) => {
        this.actionFeedback.set({ type: 'error', text: err?.error?.message || 'Failed to revoke investor access.' });
      }
    });
  }
}
