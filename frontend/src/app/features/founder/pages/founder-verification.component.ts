import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { StartupService } from '../../../core/services/startup.service';
import { Startup } from '../../../core/models/startup.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { StatutoryVerificationModalComponent } from '../../../shared/components/statutory-verification-modal/statutory-verification-modal.component';

@Component({
  selector: 'app-founder-verification',
  standalone: true,
  imports: [CommonModule, RouterModule, IstDatePipe, StatutoryVerificationModalComponent],
  template: `
    <div class="founder-verification-page">
      <!-- Header -->
      <div class="vb-page-header">
        <div>
          <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
            <span class="vb-eyebrow mb-0">MCA &amp; DPIIT Compliance Desk</span>
            <a href="https://www.mca.gov.in/content/mca/global/en/home.html" target="_blank" rel="noopener" class="small text-gold text-decoration-none fw-medium">
              Check MCA21 ↗
            </a>
            <span class="text-muted">&middot;</span>
            <a href="https://www.startupindia.gov.in/" target="_blank" rel="noopener" class="small text-gold text-decoration-none fw-medium">
              Startup India ↗
            </a>
          </div>
          <h1 class="vb-page-title">Statutory Startup Verification</h1>
          <p class="vb-page-subtitle">Track compliance status and MCA21 corporate identity verification for your registered startup entities</p>
        </div>

        <div class="d-flex gap-2">
          <a routerLink="/founder/startups" class="btn btn-outline-navy btn-sm">
            Register Startup
          </a>
        </div>
      </div>

      <!-- Quick Metrics Overview -->
      <div class="row g-3 mb-4">
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3 h-100">
            <span class="text-muted small fw-medium">Total Entities</span>
            <h3 class="fw-bold text-navy mb-0 mt-1 tabular-nums">{{ startups().length }}</h3>
            <span class="text-muted" style="font-size: 0.72rem;">Registered startups</span>
          </div>
        </div>
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3 h-100">
            <span class="text-muted small fw-medium">MCA Verified</span>
            <h3 class="fw-bold text-success mb-0 mt-1 tabular-nums">{{ countVerified() }}</h3>
            <span class="text-muted" style="font-size: 0.72rem;">Deal room active</span>
          </div>
        </div>
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3 h-100">
            <span class="text-muted small fw-medium">Under Review</span>
            <h3 class="fw-bold text-warning-emphasis mb-0 mt-1 tabular-nums">{{ countPending() }}</h3>
            <span class="text-muted" style="font-size: 0.72rem;">Screening in progress</span>
          </div>
        </div>
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3 h-100">
            <span class="text-muted small fw-medium">Action Required</span>
            <h3 class="fw-bold text-danger mb-0 mt-1 tabular-nums">{{ countActionRequired() }}</h3>
            <span class="text-muted" style="font-size: 0.72rem;">Resubmission needed</span>
          </div>
        </div>
      </div>

      <!-- Startup Verification Cards Grid -->
      @if (isLoading()) {
        <div class="text-center py-5">
          <div class="spinner-border spinner-border-sm text-gold" role="status"></div>
          <div class="text-muted mt-2 small">Loading startup verification records...</div>
        </div>
      } @else if (startups().length === 0) {
        <div class="vb-empty-state">
          <h5 class="fw-semibold text-navy mb-1">No startups registered yet</h5>
          <p class="text-slate small mb-3">Register your first Indian startup company to submit statutory verification details.</p>
          <a routerLink="/founder/startups" class="btn btn-gold btn-sm">Register Startup</a>
        </div>
      } @else {
        <div class="row g-4">
          @for (st of startups(); track st.id) {
            <div class="col-12 col-md-6 col-xxl-4">
              <div class="card border rounded-4 shadow-sm h-100 bg-white startup-verif-card d-flex flex-column justify-content-between p-4">
                <div>
                  <!-- Card Header: Logo, Name & Status Badge -->
                  <div class="d-flex justify-content-between align-items-start mb-3">
                    <div class="d-flex align-items-center gap-2">
                      <div class="startup-avatar d-flex align-items-center justify-content-center fw-bold text-navy">
                        {{ st.name.slice(0, 2).toUpperCase() }}
                      </div>
                      <div>
                        <h5 class="fw-bold text-navy mb-0 text-truncate" style="max-width: 170px;" title="{{ st.name }}">{{ st.name }}</h5>
                        <span class="badge bg-light text-navy border small">{{ st.industry || 'Technology' }}</span>
                      </div>
                    </div>

                    <!-- High-Contrast Status Badge -->
                    <span class="status-badge" [ngClass]="getStatusBadgeClass(st.verificationStatus)">
                      {{ st.verificationStatus || 'NOT_SUBMITTED' }}
                    </span>
                  </div>

                  <!-- Entity Details List -->
                  <div class="bg-subtle p-3 rounded-3 mb-3 small">
                    <div class="d-flex justify-content-between mb-1">
                      <span class="text-muted">Entity Type:</span>
                      <span class="text-navy fw-semibold">{{ st.entityType || 'Private Limited' }}</span>
                    </div>
                    <div class="d-flex justify-content-between mb-1">
                      <span class="text-muted">MCA CIN/LLPIN:</span>
                      <span class="font-monospace fw-bold text-navy">{{ maskCin(st.cinLlpin) }}</span>
                    </div>
                    <div class="d-flex justify-content-between mb-1">
                      <span class="text-muted">Company PAN:</span>
                      <span class="font-monospace fw-bold text-navy">{{ maskPan(st.companyPan) }}</span>
                    </div>
                    <div class="d-flex justify-content-between">
                      <span class="text-muted">DPIIT Status:</span>
                      <span class="fw-semibold text-gold">{{ st.dpiitRecognitionNumber ? 'Recognized' : 'Not Registered' }}</span>
                    </div>
                  </div>

                  <!-- Remarks or Warning Snippet -->
                  @if (st.verificationStatus === 'REJECTED' || st.verificationStatus === 'RESUBMISSION_REQUIRED') {
                    <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3">
                      <strong>Remarks:</strong> {{ st.rejectionReason || 'Name mismatch on PAN card. Please update.' }}
                    </div>
                  } @else if (st.verificationStatus === 'VERIFIED') {
                    <div class="text-success small fw-semibold mb-3 d-flex align-items-center gap-1">
                      <span>✓</span> Verified against MCA master database
                    </div>
                  } @else {
                    <div class="text-muted small mb-3" style="font-size: 0.74rem;">
                      Registered: {{ st.createdAt ? (st.createdAt | istDate:'date') : 'Recent' }}
                    </div>
                  }
                </div>

                <!-- Card Action Footer -->
                <div class="d-flex gap-2 pt-3 border-top mt-auto">
                  <a
                    [routerLink]="['/founder/startup-verification', st.id]"
                    class="btn btn-outline-navy btn-sm flex-grow-1 rounded-pill">
                    View Details ↗
                  </a>
                  <button
                    type="button"
                    class="btn btn-gold btn-sm px-3 rounded-pill"
                    (click)="openModalForStartup(st)">
                    {{ st.verificationStatus === 'VERIFIED' ? 'Update' : 'Verify' }}
                  </button>
                </div>

              </div>
            </div>
          }
        </div>
      }

      <!-- Statutory Verification Modal -->
      @if (selectedStartupForModal) {
        <app-statutory-verification-modal
          [startup]="selectedStartupForModal"
          (close)="selectedStartupForModal = null"
          (verified)="onUpdated()">
        </app-statutory-verification-modal>
      }

    </div>
  `,
  styles: [`
    .startup-verif-card {
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      border: 1px solid var(--border-light) !important;
    }
    .startup-verif-card:hover {
      transform: translateY(-3px);
      box-shadow: var(--shadow-md) !important;
    }
    .startup-avatar {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background-color: var(--color-bg-secondary);
      border: 1.5px solid var(--border-light);
      font-size: 0.85rem;
    }
  `]
})
export class FounderVerificationComponent implements OnInit {
  private startupService = inject(StartupService);

  startups = signal<Startup[]>([]);
  isLoading = signal(true);
  selectedStartupForModal: Startup | null = null;

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    this.startupService.getMyStartups().subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          this.startups.set(res.data);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  countVerified(): number {
    return this.startups().filter(s => s.verificationStatus === 'VERIFIED').length;
  }

  countPending(): number {
    return this.startups().filter(s => s.verificationStatus === 'PENDING' || s.verificationStatus === 'UNDER_REVIEW').length;
  }

  countActionRequired(): number {
    return this.startups().filter(s => s.verificationStatus === 'REJECTED' || s.verificationStatus === 'RESUBMISSION_REQUIRED').length;
  }

  maskCin(cin?: string): string {
    if (!cin) return 'Pending Verification';
    if (cin.length <= 10) return cin;
    return cin.slice(0, 14) + '******';
  }

  maskPan(pan?: string): string {
    if (!pan) return 'Pending';
    if (pan.length !== 10) return pan;
    return pan.slice(0, 5) + '****' + pan.slice(9);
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

  openModalForStartup(st: Startup): void {
    this.selectedStartupForModal = st;
  }

  onUpdated(): void {
    this.selectedStartupForModal = null;
    this.loadData();
  }
}
