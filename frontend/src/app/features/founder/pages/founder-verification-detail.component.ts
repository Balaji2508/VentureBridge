import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { StartupService } from '../../../core/services/startup.service';
import { Startup, StartupVerificationHistory } from '../../../core/models/startup.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { StatutoryVerificationModalComponent } from '../../../shared/components/statutory-verification-modal/statutory-verification-modal.component';
import { environment } from '../../../../environments/environment';

@Component({
  selector: 'app-founder-verification-detail',
  standalone: true,
  imports: [CommonModule, RouterModule, IstDatePipe, StatutoryVerificationModalComponent],
  template: `
    <div class="founder-verification-detail-page">
      <!-- Back Navigation Header -->
      <div class="vb-page-header">
        <div>
          <a routerLink="/founder/verification" class="text-gold text-decoration-none small fw-semibold d-inline-flex align-items-center gap-1 mb-2">
            ← Back to Verification Overview
          </a>
          <div class="d-flex flex-wrap align-items-center gap-2">
            <h1 class="vb-page-title">{{ startup()?.name }}</h1>
            @if (startup()?.verificationStatus) {
              <span class="status-badge" [ngClass]="getStatusBadgeClass(startup()?.verificationStatus)">
                {{ startup()?.verificationStatus }}
              </span>
            }
          </div>
          <p class="vb-page-subtitle">Official Ministry of Corporate Affairs (MCA) &amp; DPIIT compliance ledger</p>
        </div>

        <div class="d-flex gap-2">
          <button type="button" class="btn btn-gold btn-sm" (click)="showModal = true">
            {{ startup()?.verificationStatus === 'VERIFIED' ? 'Update Documents' : 'Submit / Resubmit Verification' }}
          </button>
        </div>
      </div>

      @if (isLoading()) {
        <div class="text-center py-5">
          <div class="spinner-border spinner-border-sm text-gold" role="status"></div>
          <div class="text-muted mt-2 small">Loading entity verification record...</div>
        </div>
      } @else if (!startup()) {
        <div class="vb-empty-state">
          <h5 class="fw-semibold text-navy">Startup not found</h5>
          <p class="text-slate small mb-3">The requested startup entity could not be located.</p>
          <a routerLink="/founder/verification" class="btn btn-outline-navy btn-sm">Back to Verification</a>
        </div>
      } @else {

        <!-- Status Explanation Banner -->
        @if (startup()?.verificationStatus === 'VERIFIED') {
          <div class="alert alert-success border rounded-3 p-3 mb-4 d-flex align-items-start gap-3">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="mt-1 flex-shrink-0"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="m9 12 2 2 4-4"/></svg>
            <div>
              <h6 class="fw-semibold mb-1">MCA &amp; DPIIT Verification Approved</h6>
              <p class="small mb-0">
                This entity passed statutory checks against MCA21 master data (CIN: {{ startup()?.cinLlpin }}, Company PAN: {{ startup()?.companyPan }}). Your deal room is active for verified investors.
              </p>
            </div>
          </div>
        } @else if (startup()?.verificationStatus === 'PENDING') {
          <div class="alert alert-info border rounded-3 p-3 mb-4 d-flex align-items-start gap-3">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="mt-1 flex-shrink-0"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
            <div>
              <h6 class="fw-semibold mb-1">Compliance Screening In Progress</h6>
              <p class="small mb-0">
                Submitted on {{ startup()?.createdAt | istDate:'date' }}. VentureBridge compliance desk is reviewing incorporation filings and DPIIT credentials.
              </p>
            </div>
          </div>
        } @else if (startup()?.verificationStatus === 'RESUBMISSION_REQUIRED' || startup()?.verificationStatus === 'REJECTED') {
          <div class="alert alert-danger border rounded-3 p-3 mb-4 d-flex align-items-start gap-3">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="mt-1 flex-shrink-0"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <div>
              <h6 class="fw-semibold mb-1">Compliance Action Required</h6>
              <p class="small mb-0">
                {{ startup()?.rejectionReason || 'Discrepancy detected between registered company name and MCA records. Please review the registration certificate and resubmit.' }}
              </p>
            </div>
          </div>
        }

        <div class="row g-4 mb-4">
          <!-- Left Column: Legal Entity Specifications -->
          <div class="col-lg-7">
            <div class="vb-surface p-4 h-100">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h5 class="fw-semibold text-navy mb-0">Statutory Legal Details</h5>
                <button type="button" class="btn btn-outline-navy btn-sm px-3 py-1" (click)="showModal = true">
                  Edit Details
                </button>
              </div>

              <div class="table-responsive">
                <table class="table table-borderless small mb-0">
                  <tbody>
                    <tr class="border-bottom">
                      <td class="text-muted ps-0" style="width: 38%;">Legal Entity Name</td>
                      <td class="fw-bold text-navy pe-0">{{ startup()?.name }}</td>
                    </tr>
                    <tr class="border-bottom">
                      <td class="text-muted ps-0">Entity Classification</td>
                      <td class="fw-semibold text-navy pe-0">{{ startup()?.entityType || 'Private Limited Company' }}</td>
                    </tr>
                    <tr class="border-bottom">
                      <td class="text-muted ps-0">MCA CIN / LLPIN</td>
                      <td class="pe-0">
                        @if (startup()?.cinLlpin) {
                          <span class="font-mono fw-semibold text-navy">{{ startup()?.cinLlpin }}</span>
                        } @else {
                          <span class="badge bg-danger-subtle text-danger border border-danger-subtle py-1 px-2 small">Required information missing</span>
                        }
                      </td>
                    </tr>
                    <tr class="border-bottom">
                      <td class="text-muted ps-0">Company PAN (10-char)</td>
                      <td class="pe-0">
                        @if (startup()?.companyPan) {
                          <span class="font-mono fw-semibold text-navy">{{ startup()?.companyPan }}</span>
                        } @else {
                          <span class="badge bg-danger-subtle text-danger border border-danger-subtle py-1 px-2 small">Required information missing</span>
                        }
                      </td>
                    </tr>
                    <tr class="border-bottom">
                      <td class="text-muted ps-0">DPIIT Recognition Number</td>
                      <td class="pe-0">
                        @if (startup()?.dpiitRecognitionNumber) {
                          <span class="font-mono fw-semibold text-gold">{{ startup()?.dpiitRecognitionNumber }}</span>
                        } @else {
                          <span class="text-muted small">Not Registered with DPIIT</span>
                        }
                      </td>
                    </tr>
                    <tr class="border-bottom">
                      <td class="text-muted ps-0">Incorporation Date</td>
                      <td class="pe-0">
                        @if (startup()?.incorporationDate) {
                          <span class="text-slate font-mono">{{ startup()?.incorporationDate }}</span>
                        } @else {
                          <span class="badge bg-danger-subtle text-danger border border-danger-subtle py-1 px-2 small">Required information missing</span>
                        }
                      </td>
                    </tr>
                    <tr>
                      <td class="text-muted ps-0 align-top">Registered Office Address</td>
                      <td class="pe-0">
                        @if (startup()?.registeredAddress || startup()?.headquarters) {
                          <span class="text-slate">{{ startup()?.registeredAddress || startup()?.headquarters }}</span>
                        } @else {
                          <span class="badge bg-danger-subtle text-danger border border-danger-subtle py-1 px-2 small">Required information missing</span>
                        }
                      </td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- Right Column: Uploaded Documents & Certifications -->
          <div class="col-lg-5">
            <div class="vb-surface p-4 h-100">
              <h5 class="fw-semibold text-navy mb-3">Compliance Documents</h5>

              <div class="d-flex flex-column gap-3 small">
                <!-- Certificate of Incorporation -->
                <div class="p-3 border rounded-3 vb-subtle-card d-flex justify-content-between align-items-center">
                  <div class="d-flex align-items-center gap-2">
                    <span class="vb-kpi-icon-sm vb-kpi-icon-blue">
                      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                    </span>
                    <div>
                      <div class="fw-bold text-navy">Certificate of Incorporation</div>
                      <span class="text-muted" style="font-size: 0.72rem;">MCA Registrar of Companies • PDF</span>
                    </div>
                  </div>
                  <div class="d-flex align-items-center gap-2">
                    @if (startup()?.incorporationCertificateUrl) {
                      <a [href]="getFileUrl(startup()?.incorporationCertificateUrl)" target="_blank" class="btn btn-sm btn-outline-navy py-0 px-2 rounded-pill small">
                        View ↗
                      </a>
                    }
                    @if (startup()?.incorporationCertificateUrl || startup()?.cinLlpin) {
                      @if (startup()?.verificationStatus === 'VERIFIED') {
                        <span class="status-badge status-verified">Verified</span>
                      } @else if (startup()?.verificationStatus === 'PENDING' || startup()?.verificationStatus === 'UNDER_REVIEW') {
                        <span class="status-badge status-under-review">Pending Review</span>
                      } @else if (startup()?.verificationStatus === 'REJECTED' || startup()?.verificationStatus === 'RESUBMISSION_REQUIRED') {
                        <span class="status-badge status-rejected">Action Required</span>
                      } @else {
                        <span class="status-badge status-pending">Submitted</span>
                      }
                    } @else {
                      <span class="badge bg-light text-muted border">NOT UPLOADED</span>
                    }
                  </div>
                </div>

                <!-- Company PAN Card -->
                <div class="p-3 border rounded-3 bg-light d-flex justify-content-between align-items-center">
                  <div class="d-flex align-items-center gap-2">
                    <span class="fs-4">🪪</span>
                    <div>
                      <div class="fw-bold text-navy">Company PAN Card</div>
                      <span class="text-muted" style="font-size: 0.72rem;">Income Tax Dept • PDF</span>
                    </div>
                  </div>
                  <div class="d-flex align-items-center gap-2">
                    @if (startup()?.panCertificateUrl) {
                      <a [href]="getFileUrl(startup()?.panCertificateUrl)" target="_blank" class="btn btn-sm btn-outline-navy py-0 px-2 rounded-pill small">
                        View ↗
                      </a>
                    }
                    @if (startup()?.companyPan) {
                      @if (startup()?.verificationStatus === 'VERIFIED') {
                        <span class="status-badge status-verified">Verified</span>
                      } @else if (startup()?.verificationStatus === 'PENDING' || startup()?.verificationStatus === 'UNDER_REVIEW') {
                        <span class="status-badge status-under-review">Pending Review</span>
                      } @else if (startup()?.verificationStatus === 'REJECTED' || startup()?.verificationStatus === 'RESUBMISSION_REQUIRED') {
                        <span class="status-badge status-rejected">Action Required</span>
                      } @else {
                        <span class="status-badge status-pending">Submitted</span>
                      }
                    } @else {
                      <span class="badge bg-light text-muted border">NOT UPLOADED</span>
                    }
                  </div>
                </div>

                <!-- DPIIT Startup India Certificate -->
                <div class="p-3 border rounded-3 bg-light d-flex justify-content-between align-items-center">
                  <div class="d-flex align-items-center gap-2">
                    <span class="fs-4">🏛️</span>
                    <div>
                      <div class="fw-bold text-navy">DPIIT Recognition Certificate</div>
                      <span class="text-muted" style="font-size: 0.72rem;">Startup India • DPIIT</span>
                    </div>
                  </div>
                  <div class="d-flex align-items-center gap-2">
                    @if (startup()?.dpiitCertificateUrl) {
                      <a [href]="getFileUrl(startup()?.dpiitCertificateUrl)" target="_blank" class="btn btn-sm btn-outline-navy py-0 px-2 rounded-pill small">
                        View ↗
                      </a>
                    }
                    @if (startup()?.dpiitRecognitionNumber || startup()?.dpiitCertificateUrl) {
                      <span class="status-badge status-verified">Recognized</span>
                    } @else {
                      <span class="badge bg-light text-muted border">NOT UPLOADED</span>
                    }
                  </div>
                </div>
              </div>

              <div class="p-3 bg-subtle rounded-3 mt-4 small border">
                <span class="fw-semibold text-navy d-block mb-1">Official Verification Portals:</span>
                <div class="d-flex flex-column gap-1">
                  <a href="https://www.mca.gov.in/content/mca/global/en/home.html" target="_blank" class="text-gold text-decoration-none">
                    ↗ MCA21 Company Master Data Portal
                  </a>
                  <a href="https://www.startupindia.gov.in/" target="_blank" class="text-gold text-decoration-none">
                    ↗ Startup India DPIIT Recognition Portal
                  </a>
                </div>
              </div>

            </div>
          </div>
        </div>

        <!-- Compliance Review Audit History -->
        <div class="vb-surface p-4">
          <h5 class="fw-semibold text-navy mb-3">Compliance Review &amp; Audit History</h5>
          @if (history().length === 0) {
            <p class="text-slate small mb-0">No audit log entries recorded yet.</p>
          } @else {
            <div class="table-responsive">
              <table class="table vb-table table-hover align-middle mb-0 small">
                <thead>
                  <tr>
                    <th>Status</th>
                    <th>Remarks & Findings</th>
                    <th>Reviewed By</th>
                    <th>Timestamp (IST)</th>
                  </tr>
                </thead>
                <tbody>
                  @for (h of history(); track h.id) {
                    <tr>
                      <td>
                        <span class="status-badge" [ngClass]="getStatusBadgeClass(h.status)">
                          {{ h.status }}
                        </span>
                      </td>
                      <td>{{ h.notes || 'Status updated by compliance review desk' }}</td>
                      <td><span class="text-muted">{{ h.reviewedBy || 'Compliance Admin' }}</span></td>
                      <td>{{ h.createdAt | istDate:'datetime' }}</td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>

      }

      <!-- Verification Submission Modal -->
      @if (showModal && startup()) {
        <app-statutory-verification-modal
          [startup]="startup()!"
          (close)="showModal = false"
          (verified)="onUpdated()">
        </app-statutory-verification-modal>
      }

    </div>
  `
})
export class FounderVerificationDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private startupService = inject(StartupService);

  startup = signal<Startup | null>(null);
  history = signal<StartupVerificationHistory[]>([]);
  isLoading = signal(true);
  showModal = false;

  ngOnInit(): void {
    this.route.paramMap.subscribe(params => {
      const idParam = params.get('startupId');
      if (idParam) {
        this.loadStartup(Number(idParam));
      } else {
        this.loadDefaultStartup();
      }
    });
  }

  loadDefaultStartup(): void {
    this.startupService.getMyStartups().subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data && res.data.length > 0) {
          const st = res.data[0];
          this.startup.set(st);
          this.loadHistory(st.id);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  loadStartup(id: number): void {
    this.isLoading.set(true);
    this.startupService.getMyStartups().subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          const found = res.data.find(s => s.id === id) || res.data[0];
          this.startup.set(found);
          this.loadHistory(found.id);
        }
      },
      error: () => this.isLoading.set(false)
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

  onUpdated(): void {
    this.showModal = false;
    if (this.startup()) {
      this.loadStartup(this.startup()!.id);
    }
  }

  getFileUrl(path?: string): string {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    const cleanPath = path.startsWith('/') ? path : '/' + path;
    return `${environment.apiUrl.replace('/api/v1', '')}${cleanPath}`;
  }

  getStatusBadgeClass(status?: string): string {
    switch ((status || '').toUpperCase()) {
      case 'VERIFIED': return 'status-verified';
      case 'PENDING':
      case 'UNDER_REVIEW': return 'status-under-review';
      case 'REJECTED':
      case 'RESUBMISSION_REQUIRED': return 'status-rejected';
      default: return 'status-pending';
    }
  }
}
