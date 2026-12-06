import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { StartupService } from '../../../core/services/startup.service';
import { Startup, StartupDocument, StartupVerificationHistory, VerificationStatus } from '../../../core/models/startup.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-admin-verifications',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, IstDatePipe],
  template: `
    <div class="verifications-desk py-3">
      <div class="container-fluid px-0">

        <!-- Header -->
        <div class="vb-page-header">
          <div>
            <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
              <span class="vb-eyebrow mb-0">Statutory Compliance Desk</span>
              <a href="https://www.mca.gov.in/content/mca/global/en/home.html" target="_blank" class="small text-gold text-decoration-none fw-medium">
                MCA Master Data ↗
              </a>
              <span class="text-slate">•</span>
              <a href="https://www.startupindia.gov.in/" target="_blank" class="small text-gold text-decoration-none fw-medium">
                Startup India DPIIT ↗
              </a>
            </div>
            <h1 class="vb-page-title">Indian Startup Statutory Verification Desk</h1>
            <p class="vb-page-subtitle">Review legal entity incorporation, MCA CIN/LLPIN credentials, PAN validity, and compliance documents</p>
          </div>
          <div class="d-flex gap-2">
            <button class="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-1" (click)="loadStartups()">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
              Refresh Desk
            </button>
            <a routerLink="/admin/dashboard" class="btn btn-outline-navy btn-sm">
              ← Back to Admin
            </a>
          </div>
        </div>

        <!-- Status Filter Tabs -->
        <div class="vb-segmented mb-4">
          <button
            type="button"
            [class.active]="selectedStatus === 'ALL'"
            (click)="setStatusFilter('ALL')">
            All Filings
          </button>
          <button
            type="button"
            [class.active]="selectedStatus === 'PENDING'"
            (click)="setStatusFilter('PENDING')">
            Pending Review
            @if (countPending() > 0) {
              <span class="badge bg-danger rounded-pill ms-1 font-mono">{{ countPending() }}</span>
            }
          </button>
          <button
            type="button"
            [class.active]="selectedStatus === 'VERIFIED'"
            (click)="setStatusFilter('VERIFIED')">
            Verified Entities
          </button>
          <button
            type="button"
            [class.active]="selectedStatus === 'RESUBMISSION_REQUIRED'"
            (click)="setStatusFilter('RESUBMISSION_REQUIRED')">
            Action / Resubmit
          </button>
          <button
            type="button"
            [class.active]="selectedStatus === 'REJECTED'"
            (click)="setStatusFilter('REJECTED')">
            Rejected
          </button>
        </div>

        <!-- Startups Table -->
        @if (isLoading()) {
          <div class="vb-surface p-4">
            @for (i of [1,2,3]; track i) {
              <div class="vb-skeleton mb-2" style="height: 56px;"></div>
            }
          </div>
        } @else if (startups().length === 0) {
          <div class="vb-surface vb-empty-state my-4">
            <div class="vb-empty-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
            </div>
            <h5 class="fw-semibold text-navy mb-1">No Filings Found</h5>
            <p class="text-slate small mb-0">No startup entities match the filter "{{ selectedStatus }}".</p>
          </div>
        } @else {
          <div class="vb-surface overflow-hidden">
            <div class="table-responsive">
              <table class="table vb-table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th class="ps-4">Startup &amp; Founder</th>
                    <th>Legal Entity</th>
                    <th>MCA CIN / LLPIN</th>
                    <th>Company PAN</th>
                    <th>Documents</th>
                    <th>Status</th>
                    <th class="text-end pe-4">Compliance Review</th>
                  </tr>
                </thead>
                <tbody class="small">
                  @for (st of startups(); track st.id) {
                    <tr>
                      <td class="ps-4">
                        <div class="fw-semibold text-navy">{{ st.name }}</div>
                        <div class="text-muted" style="font-size: 0.75rem;">{{ st.founderName }} ({{ st.founderEmail }})</div>
                        <div class="text-slate" style="font-size: 0.72rem;">{{ st.city || st.headquarters || 'India' }}</div>
                      </td>
                      <td>
                        <span class="badge bg-light text-navy border">{{ st.entityType || 'Pending Registration' }}</span>
                      </td>
                      <td>
                        @if (st.cinLlpin) {
                          <code class="fw-bold text-navy">{{ st.cinLlpin }}</code>
                        } @else {
                          <span class="badge bg-warning-subtle text-warning-emphasis border">Missing CIN</span>
                        }
                      </td>
                      <td>
                        @if (st.companyPan) {
                          <code class="fw-bold text-navy">{{ st.companyPan }}</code>
                        } @else {
                          <span class="badge bg-warning-subtle text-warning-emphasis border">Missing PAN</span>
                        }
                      </td>
                      <td>
                        <div class="d-flex flex-wrap gap-1">
                          @if (st.incorporationCertificateUrl) {
                            <span class="badge bg-primary-subtle text-primary border" title="Incorporation Certificate Uploaded">ROC Cert ✓</span>
                          }
                          @if (st.dpiitCertificateUrl || st.dpiitRecognitionNumber) {
                            <span class="badge bg-gold-subtle text-navy border" title="DPIIT Certificate Uploaded">DPIIT ✓</span>
                          }
                          @if (!st.incorporationCertificateUrl && !st.dpiitCertificateUrl && (!st.documents || st.documents.length === 0)) {
                            <span class="text-muted small">None Uploaded</span>
                          } @else if (st.documents && st.documents.length > 0) {
                            <span class="badge bg-light text-navy border">{{ st.documents.length }} doc(s)</span>
                          }
                        </div>
                      </td>
                      <td>
                        @if (st.verificationStatus === 'VERIFIED') {
                          <span class="badge bg-success-subtle text-success border border-success-subtle px-2 py-1">VERIFIED</span>
                        } @else if (st.verificationStatus === 'PENDING') {
                          <span class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle px-2 py-1">PENDING</span>
                        } @else if (st.verificationStatus === 'UNDER_REVIEW') {
                          <span class="badge bg-info-subtle text-info border border-info-subtle px-2 py-1">UNDER REVIEW</span>
                        } @else if (st.verificationStatus === 'RESUBMISSION_REQUIRED') {
                          <span class="badge bg-warning text-dark px-2 py-1">ACTION REQUIRED</span>
                        } @else if (st.verificationStatus === 'REJECTED') {
                          <span class="badge bg-danger-subtle text-danger border border-danger-subtle px-2 py-1">REJECTED</span>
                        } @else {
                          <span class="badge bg-light text-muted border px-2 py-1">NOT SUBMITTED</span>
                        }
                      </td>
                      <td class="text-end pe-3">
                        <button class="btn btn-outline-navy btn-sm rounded-pill px-3 py-1" (click)="openReviewModal(st)">
                          Review Documents →
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          </div>
        }

      </div>

      <!-- Comprehensive Review & Document Inspection Modal -->
      @if (selectedStartup) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container vb-modal-lg p-4" style="max-width: 820px; max-height: 90vh; overflow-y: auto;">

            <!-- Modal Header -->
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <div>
                <div class="d-flex align-items-center gap-2">
                  <span class="badge-gold-subtle">Statutory Review Desk</span>
                  <span class="badge" [ngClass]="getVerificationBadgeClass(selectedStartup.verificationStatus)">
                    {{ selectedStartup.verificationStatus }}
                  </span>
                </div>
                <h4 class="fw-bold text-navy mb-0 mt-1">{{ selectedStartup.name }}</h4>
                <span class="text-slate small">Founder: {{ selectedStartup.founderName }} ({{ selectedStartup.founderEmail }})</span>
              </div>
              <button class="btn-close" (click)="closeModal()"></button>
            </div>

            <!-- Legal Specifications Grid -->
            <div class="bg-light p-3 rounded-4 mb-4 small border">
              <div class="d-flex justify-content-between align-items-center mb-2 pb-2 border-bottom">
                <span class="fw-bold text-navy">Corporate Governance Credentials</span>
                <div class="d-flex gap-2">
                  <a href="https://www.mca.gov.in/content/mca/global/en/home.html" target="_blank" class="small text-gold text-decoration-none fw-semibold">
                    MCA Master Data ↗
                  </a>
                  <span class="text-slate">•</span>
                  <a href="https://www.startupindia.gov.in/" target="_blank" class="small text-gold text-decoration-none fw-semibold">
                    Startup India ↗
                  </a>
                </div>
              </div>

              <div class="row g-2">
                <div class="col-md-4 col-6">
                  <span class="text-muted d-block" style="font-size: 0.72rem;">Entity Classification</span>
                  <strong class="text-navy">{{ selectedStartup.entityType || 'Not Provided' }}</strong>
                </div>
                <div class="col-md-4 col-6">
                  <span class="text-muted d-block" style="font-size: 0.72rem;">MCA CIN / LLPIN</span>
                  <code class="fw-bold text-navy">{{ selectedStartup.cinLlpin || 'Missing' }}</code>
                </div>
                <div class="col-md-4 col-6">
                  <span class="text-muted d-block" style="font-size: 0.72rem;">Company PAN (10-char)</span>
                  <code class="fw-bold text-navy">{{ selectedStartup.companyPan || 'Missing' }}</code>
                </div>
                <div class="col-md-4 col-6">
                  <span class="text-muted d-block" style="font-size: 0.72rem;">DPIIT Recognition No.</span>
                  <strong class="text-gold">{{ selectedStartup.dpiitRecognitionNumber || 'N/A' }}</strong>
                </div>
                <div class="col-md-4 col-6">
                  <span class="text-muted d-block" style="font-size: 0.72rem;">Incorporation Date</span>
                  <span class="text-navy">{{ selectedStartup.incorporationDate || 'Not Provided' }}</span>
                </div>
                <div class="col-md-4 col-6">
                  <span class="text-muted d-block" style="font-size: 0.72rem;">Funding Stage</span>
                  <span class="text-navy">{{ selectedStartup.fundingStage || 'Seed' }}</span>
                </div>
                <div class="col-12 mt-1">
                  <span class="text-muted d-block" style="font-size: 0.72rem;">Registered Office Address</span>
                  <span class="text-navy">{{ selectedStartup.registeredAddress || selectedStartup.headquarters || 'Not Provided' }}</span>
                </div>
              </div>
            </div>

            <!-- Uploaded Statutory Documents Section -->
            <div class="mb-4">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <h6 class="fw-bold text-navy mb-0">📄 Uploaded Statutory Documents for Inspection</h6>
                <span class="text-muted small">{{ documents().length }} Document(s) Attached</span>
              </div>

              @if (isLoadingDocs()) {
                <div class="text-center py-3">
                  <div class="spinner-border spinner-border-sm text-gold" role="status"></div>
                  <span class="text-muted small ms-2">Loading documents...</span>
                </div>
              } @else if (documents().length === 0) {
                <div class="alert alert-warning py-3 px-3 small rounded-3 mb-0 d-flex align-items-center gap-2">
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="flex-shrink-0"><path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"></path><line x1="12" y1="9" x2="12" y2="13"></line><line x1="12" y1="17" x2="12.01" y2="17"></line></svg>
                  <div>
                    <strong>No statutory files uploaded yet.</strong> The founder has not attached Certificate of Incorporation or PAN proof. If details are missing, choose <em>Request Resubmission / Correction</em>.
                  </div>
                </div>
              } @else {
                <div class="list-group rounded-3 border">
                  @for (doc of documents(); track doc.filePath) {
                    <div class="list-group-item d-flex justify-content-between align-items-center p-3">
                      <div class="d-flex align-items-center gap-3">
                        <div class="doc-icon-badge p-2 rounded-3 bg-subtle border text-navy">
                          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                        </div>
                        <div>
                          <div class="fw-semibold text-navy">{{ doc.title }}</div>
                          <div class="text-muted small d-flex gap-2 align-items-center" style="font-size: 0.75rem;">
                            <span class="badge bg-subtle text-navy border">{{ doc.documentType }}</span>
                            @if (doc.fileSize) {
                              <span class="font-mono">{{ formatFileSize(doc.fileSize) }}</span>
                            }
                            <span>• Uploaded {{ doc.createdAt | istDate:'date' }}</span>
                          </div>
                        </div>
                      </div>

                      <div class="d-flex align-items-center gap-2">
                        <button
                          type="button"
                          class="btn btn-sm btn-outline-navy px-3 py-1 d-inline-flex align-items-center gap-1"
                          (click)="previewDocument(doc)">
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path><circle cx="12" cy="12" r="3"></circle></svg>
                          Preview
                        </button>
                        <a
                          [href]="getFileUrl(doc.filePath)"
                          target="_blank"
                          download
                          class="btn btn-sm btn-outline-navy px-3 py-1 d-inline-flex align-items-center gap-1">
                          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"></path><polyline points="7 10 12 15 17 10"></polyline><line x1="12" y1="15" x2="12" y2="3"></line></svg>
                          Download
                        </a>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Review Decision Form -->
            <form (ngSubmit)="submitReview()" class="pt-2 border-top">
              @if (!selectedStartup.cinLlpin || !selectedStartup.companyPan) {
                <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3">
                  <strong>Statutory Gating Notice:</strong> Corporate Identity Number (CIN/LLPIN) or Company PAN is missing. Approval is restricted until the founder provides these statutory credentials. Please select <em>Request Resubmission / Correction</em>.
                </div>
              }

              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy">Review Decision *</label>
                <select class="form-select" [(ngModel)]="reviewDecision" name="reviewDecision" required>
                  <option value="VERIFIED" [disabled]="!selectedStartup.cinLlpin || !selectedStartup.companyPan">
                    Approve &amp; Mark VERIFIED {{ (!selectedStartup.cinLlpin || !selectedStartup.companyPan) ? '(Disabled - Missing CIN/PAN)' : '(Enables Deal Room & Investor Discovery)' }}
                  </option>
                  <option value="UNDER_REVIEW">Mark UNDER REVIEW (Screening Documents in Process)</option>
                  <option value="RESUBMISSION_REQUIRED">Request Resubmission / Correction (Defects in Document or Data)</option>
                  <option value="REJECTED">Reject Verification (Non-compliant entity or falsified records)</option>
                </select>
              </div>

              <!-- Quick Reasons Fill -->
              <div class="mb-2">
                <label class="form-label small fw-semibold text-navy mb-1">Quick Note Templates:</label>
                <div class="d-flex flex-wrap gap-1">
                  <button type="button" class="btn btn-sm btn-outline-navy py-0 px-2 small" (click)="setReason('Verified against MCA21 master data. Corporate entity details authenticated.')">
                    MCA Verified
                  </button>
                  <button type="button" class="btn btn-sm btn-outline-navy py-0 px-2 small" (click)="setReason('Incorporation certificate document is blurred or incomplete. Please upload an official MCA PDF.')">
                    Blurred Document
                  </button>
                  <button type="button" class="btn btn-sm btn-outline-navy py-0 px-2 small" (click)="setReason('21-digit CIN / LLPIN does not match Ministry of Corporate Affairs records. Please verify spelling.')">
                    CIN Mismatch
                  </button>
                  <button type="button" class="btn btn-sm btn-outline-navy py-0 px-2 small" (click)="setReason('Company PAN format invalid or does not correspond to registered corporate name.')">
                    PAN Discrepancy
                  </button>
                </div>
              </div>

              <div class="mb-4">
                <label class="form-label small fw-semibold text-navy">Reviewer Notes & Action Instructions (Sent to Founder) *</label>
                <textarea
                  class="form-control rounded-3"
                  rows="3"
                  placeholder="Provide explicit notes explaining approval confirmation or exact document corrections required..."
                  [(ngModel)]="reviewNotes"
                  name="reviewNotes"></textarea>
              </div>

              <!-- Audit History Timeline Accordion -->
              @if (history().length > 0) {
                <div class="mb-4 p-3 bg-light rounded-3 border small">
                  <span class="fw-bold text-navy d-block mb-2">📜 Previous Review Audit Log ({{ history().length }} entries)</span>
                  <div class="d-flex flex-column gap-2">
                    @for (h of history(); track h.id) {
                      <div class="d-flex justify-content-between align-items-start border-bottom pb-1">
                        <div>
                          <span class="badge" [ngClass]="getVerificationBadgeClass(h.status)">{{ h.status }}</span>
                          <span class="text-navy ms-2">{{ h.notes || 'No review notes provided' }}</span>
                        </div>
                        <span class="text-muted" style="font-size: 0.72rem;">{{ h.reviewedBy }} • {{ h.createdAt | istDate:'datetime' }}</span>
                      </div>
                    }
                  </div>
                </div>
              }

              <!-- Actions -->
              <div class="d-flex justify-content-end gap-2 pt-2 border-top">
                <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="closeModal()">Cancel</button>
                <button
                  type="submit"
                  class="btn btn-gold py-2 px-4 shadow-sm"
                  [disabled]="isSubmitting || (reviewDecision === 'VERIFIED' && (!selectedStartup.cinLlpin || !selectedStartup.companyPan))">
                  {{ isSubmitting ? 'Recording Audit Decision...' : 'Save & Dispatch Decision' }}
                </button>
              </div>
            </form>

          </div>
        </div>
      }

      <!-- Document Preview Modal -->
      @if (previewDoc()) {
        <div class="vb-modal-overlay" style="z-index: 1060;">
          <div class="vb-modal-container vb-modal-lg p-4" style="max-width: 900px; height: 85vh; display: flex; flex-direction: column;">

            <div class="d-flex justify-content-between align-items-center pb-2 border-bottom mb-3">
              <div>
                <h5 class="fw-bold text-navy mb-0">Document Preview: {{ previewDoc()?.title }}</h5>
                <span class="text-muted small">{{ previewDoc()?.filePath }}</span>
              </div>
              <div class="d-flex gap-2">
                <a [href]="getFileUrl(previewDoc()?.filePath || '')" target="_blank" class="btn btn-sm btn-outline-navy rounded-pill px-3">
                  Open External ↗
                </a>
                <button class="btn-close" (click)="previewDoc.set(null)"></button>
              </div>
            </div>

            <div class="flex-grow-1 bg-light rounded-3 p-2 overflow-hidden position-relative d-flex align-items-center justify-content-center">
              @if (isPdf(previewDoc()?.filePath)) {
                <iframe
                  [src]="getSafeFileUrl(previewDoc()?.filePath || '')"
                  class="w-100 h-100 rounded-3 border-0"
                  title="Document Preview">
                </iframe>
              } @else {
                <img
                  [src]="getFileUrl(previewDoc()?.filePath || '')"
                  alt="Document Preview"
                  class="img-fluid rounded-3 shadow-sm"
                  style="max-height: 100%; object-fit: contain;" />
              }
            </div>

            <div class="pt-3 border-top mt-3 d-flex justify-content-end">
              <button class="btn btn-pill-subtle py-2 px-4" (click)="previewDoc.set(null)">Close Preview</button>
            </div>

          </div>
        </div>
      }

    </div>
  `,
  styles: [`
    .btn-navy {
      background: #101D36;
      color: #ffffff;
      border: 1px solid #101D36;
    }
    :host-context([data-theme="dark"]) .btn-navy,
    [data-theme="dark"] .btn-navy {
      background: #E9B85F !important;
      color: #101D36 !important;
      border-color: #E9B85F !important;
      font-weight: 700 !important;
    }
    :host-context([data-theme="dark"]) .btn-outline-navy,
    [data-theme="dark"] .btn-outline-navy {
      color: #F5F7FA !important;
      border-color: #475569 !important;
    }
    :host-context([data-theme="dark"]) .btn-outline-navy:hover,
    [data-theme="dark"] .btn-outline-navy:hover {
      background-color: #222E42 !important;
      color: #E9B85F !important;
      border-color: #E9B85F !important;
    }
    .doc-icon-badge {
      width: 44px;
      height: 44px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.25rem;
    }
  `]
})
export class AdminVerificationsComponent implements OnInit {
  private startupService = inject(StartupService);
  private sanitizer = inject(DomSanitizer);

  startups = signal<Startup[]>([]);
  documents = signal<StartupDocument[]>([]);
  history = signal<StartupVerificationHistory[]>([]);
  previewDoc = signal<StartupDocument | null>(null);

  isLoading = signal(true);
  isLoadingDocs = signal(false);
  selectedStatus = 'ALL';

  selectedStartup: Startup | null = null;
  reviewDecision: 'VERIFIED' | 'REJECTED' | 'RESUBMISSION_REQUIRED' | 'UNDER_REVIEW' = 'VERIFIED';
  reviewNotes = '';
  isSubmitting = false;

  ngOnInit(): void {
    this.loadStartups();
  }

  loadStartups(): void {
    this.isLoading.set(true);
    this.startupService.getAdminVerifications(this.selectedStatus).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          this.startups.set(res.data);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  countPending(): number {
    return this.startups().filter(s => s.verificationStatus === 'PENDING' || s.verificationStatus === 'UNDER_REVIEW').length;
  }

  setStatusFilter(status: string): void {
    this.selectedStatus = status;
    this.loadStartups();
  }

  openReviewModal(startup: Startup): void {
    this.selectedStartup = startup;
    const hasMissingDetails = !startup.cinLlpin || !startup.companyPan;
    this.reviewDecision = hasMissingDetails ? 'RESUBMISSION_REQUIRED' : (startup.verificationStatus === 'VERIFIED' ? 'VERIFIED' : 'VERIFIED');
    this.reviewNotes = hasMissingDetails
      ? 'Statutory Gating: Corporate Identity Number (CIN/LLPIN) or Company PAN is missing. Verification requires complete Indian statutory credentials.'
      : (startup.rejectionReason || 'Verified against MCA21 master data. Corporate entity details authenticated.');

    // Populate documents from response or fetch dedicated
    this.loadDocuments(startup);
    this.loadHistory(startup.id);
  }

  loadDocuments(startup: Startup): void {
    this.isLoadingDocs.set(true);
    this.startupService.getAdminVerificationDocuments(startup.id).subscribe({
      next: (res) => {
        this.isLoadingDocs.set(false);
        if (res.success && res.data && res.data.length > 0) {
          this.documents.set(res.data);
        } else if (startup.documents && startup.documents.length > 0) {
          this.documents.set(startup.documents);
        } else {
          // Synthesize documents from URLs if present
          const synth: StartupDocument[] = [];
          if (startup.incorporationCertificateUrl) {
            synth.push({
              startupId: startup.id,
              title: 'Certificate of Incorporation (ROC)',
              documentType: 'INCORPORATION_CERTIFICATE',
              filePath: startup.incorporationCertificateUrl,
              createdAt: startup.createdAt
            });
          }
          if (startup.dpiitCertificateUrl) {
            synth.push({
              startupId: startup.id,
              title: 'DPIIT Recognition Certificate',
              documentType: 'DPIIT_CERTIFICATE',
              filePath: startup.dpiitCertificateUrl,
              createdAt: startup.createdAt
            });
          }
          this.documents.set(synth);
        }
      },
      error: () => {
        this.isLoadingDocs.set(false);
        const synth: StartupDocument[] = [];
        if (startup.incorporationCertificateUrl) {
          synth.push({
            startupId: startup.id,
            title: 'Certificate of Incorporation (ROC)',
            documentType: 'INCORPORATION_CERTIFICATE',
            filePath: startup.incorporationCertificateUrl,
            createdAt: startup.createdAt
          });
        }
        if (startup.dpiitCertificateUrl) {
          synth.push({
            startupId: startup.id,
            title: 'DPIIT Recognition Certificate',
            documentType: 'DPIIT_CERTIFICATE',
            filePath: startup.dpiitCertificateUrl,
            createdAt: startup.createdAt
          });
        }
        this.documents.set(synth);
      }
    });
  }

  loadHistory(startupId: number): void {
    this.startupService.getVerificationHistory(startupId).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.history.set(res.data);
        }
      }
    });
  }

  closeModal(): void {
    this.selectedStartup = null;
    this.documents.set([]);
    this.history.set([]);
    this.previewDoc.set(null);
  }

  previewDocument(doc: StartupDocument): void {
    this.previewDoc.set(doc);
  }

  setReason(reason: string): void {
    this.reviewNotes = reason;
  }

  getFileUrl(path: string): string {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) {
      return path;
    }
    const cleanPath = path.startsWith('/') ? path : '/' + path;
    return `${environment.apiUrl.replace('/api/v1', '')}${cleanPath}`;
  }

  getSafeFileUrl(path: string): SafeResourceUrl {
    const url = this.getFileUrl(path);
    return this.sanitizer.bypassSecurityTrustResourceUrl(url);
  }

  isPdf(path?: string): boolean {
    if (!path) return false;
    return path.toLowerCase().endsWith('.pdf');
  }

  formatFileSize(bytes?: number): string {
    if (!bytes) return '';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  }

  getVerificationBadgeClass(status?: string): string {
    switch (status?.toUpperCase()) {
      case 'VERIFIED': return 'bg-success-subtle text-success border border-success-subtle';
      case 'PENDING':
      case 'PENDING_REVIEW':
      case 'UNDER_REVIEW': return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      case 'RESUBMISSION_REQUIRED':
      case 'ACTION_REQUIRED': return 'bg-warning text-dark border';
      case 'REJECTED': return 'bg-danger-subtle text-danger border border-danger-subtle';
      default: return 'bg-light text-muted border';
    }
  }

  submitReview(): void {
    if (!this.selectedStartup) return;

    this.isSubmitting = true;
    this.startupService.reviewVerification(this.selectedStartup.id, {
      status: this.reviewDecision,
      notes: this.reviewNotes
    }).subscribe({
      next: (res) => {
        this.isSubmitting = false;
        if (res.success) {
          this.closeModal();
          this.loadStartups();
        }
      },
      error: (err) => {
        this.isSubmitting = false;
        alert(err.error?.message || 'Failed to update review status');
      }
    });
  }
}
