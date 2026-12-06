import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { StartupService } from '../../../core/services/startup.service';
import { Startup } from '../../../core/models/startup.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { StatutoryVerificationModalComponent } from '../../../shared/components/statutory-verification-modal/statutory-verification-modal.component';

@Component({
  selector: 'app-founder-fundraising',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, InrCurrencyPipe, StatutoryVerificationModalComponent],
  template: `
    <div class="founder-fundraising-page">
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Capital Strategy</div>
          <h1 class="vb-page-title">Fundraising &amp; Deal Room</h1>
          <p class="vb-page-subtitle">Manage capital rounds, valuation parameters, and institutional term sheets</p>
        </div>
      </div>

      @if (isLoading()) {
        <div class="text-center py-5">
          <div class="spinner-border spinner-border-sm text-gold" role="status"></div>
        </div>
      } @else if (!activeStartup()) {
        <div class="vb-empty-state">
          <p class="text-slate small mb-3">Please register a startup before managing fundraising terms.</p>
          <a routerLink="/founder/startups" class="btn btn-gold btn-sm">Register Startup</a>
        </div>
      } @else {

        <!-- RESTRICTION GUARD: IF NOT VERIFIED -->
        @if (activeStartup()!.verificationStatus !== 'VERIFIED') {
          <div class="vb-surface p-4 p-md-5 text-center mb-4" style="border-top: 3px solid var(--vb-accent-bright);">
            <div class="vb-kpi-icon vb-kpi-icon-gold mx-auto mb-3">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/></svg>
            </div>
            <div class="mb-2">
              <span class="status-badge status-pending">Status: {{ activeStartup()!.verificationStatus }}</span>
            </div>
            <h4 class="fw-bold text-navy mb-2">Fundraising Room &amp; Term Sheet Locked</h4>
            <p class="text-slate small mx-auto mb-4" style="max-width: 600px; line-height: 1.65;">
              Pursuant to Indian statutory regulations (Ministry of Corporate Affairs &amp; Income Tax Act), startups must complete MCA CIN/LLPIN and Company PAN verification before publishing valuation caps or receiving commitments.
            </p>
            <div class="d-flex flex-wrap justify-content-center gap-2">
              <button type="button" class="btn btn-gold btn-sm" (click)="showVerificationModal = true">
                Submit Verification Documents
              </button>
              <a routerLink="/founder/verification" class="btn btn-outline-navy btn-sm">
                Check Verification Status
              </a>
            </div>
          </div>
        } @else {
          <!-- VERIFIED: ACTIVE FUNDRAISING SUITE -->
          <div class="alert alert-success rounded-3 p-3 mb-4 d-flex align-items-center gap-3 border">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="flex-shrink-0"><polyline points="20 6 9 17 4 12"/></svg>
            <div>
              <strong class="d-block small">MCA Verified Entity: Eligible for Public Fundraising</strong>
              <span class="small">CIN: {{ activeStartup()!.cinLlpin }} &middot; PAN: {{ activeStartup()!.companyPan }}</span>
            </div>
          </div>

          <!-- Active Round Metrics -->
          <div class="row g-3 mb-4">
            <div class="col-md-3 col-6">
              <div class="vb-surface p-3 h-100">
                <span class="text-muted small">Target Round</span>
                <h4 class="fw-bold text-navy mb-0 mt-1 tabular-nums">{{ activeStartup()!.fundingAmountRequired | inrCurrency }}</h4>
                <span class="text-muted small">{{ activeStartup()!.fundingStage || 'Seed Round' }}</span>
              </div>
            </div>
            <div class="col-md-3 col-6">
              <div class="vb-surface p-3 h-100">
                <span class="text-muted small">Valuation Cap</span>
                <h4 class="fw-bold text-gold mb-0 mt-1 tabular-nums">{{ (activeStartup()!.valuation || 150000000) | inrCurrency }}</h4>
                <span class="text-muted small">Pre-Money</span>
              </div>
            </div>
            <div class="col-md-3 col-6">
              <div class="vb-surface p-3 h-100">
                <span class="text-muted small">Min. Ticket Size</span>
                <h4 class="fw-bold text-navy mb-0 mt-1 tabular-nums">&#8377;10 Lakhs</h4>
                <span class="text-muted small">Per Syndicate / Angel</span>
              </div>
            </div>
            <div class="col-md-3 col-6">
              <div class="vb-surface p-3 h-100">
                <span class="text-muted small">Securities Offered</span>
                <h4 class="fw-bold text-navy mb-0 mt-1">CCPS</h4>
                <span class="text-muted small">Compulsory Convertible</span>
              </div>
            </div>
          </div>

          <!-- Term Sheet Overview -->
          <div class="vb-surface p-4 mb-4">
            <h5 class="fw-semibold text-navy mb-3">Live Term Sheet &amp; Dilution Model</h5>
            <div class="table-responsive">
              <table class="table vb-table table-bordered align-middle small mb-0">
                <thead class="table-light">
                  <tr>
                    <th>Shareholder Class</th>
                    <th>Current Ownership</th>
                    <th>Post-Round Dilution</th>
                    <th>Board Representation</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>Founders & Core Team</td>
                    <td>85.0%</td>
                    <td>70.0%</td>
                    <td>2 Seats (Majority)</td>
                  </tr>
                  <tr>
                    <td>ESOP Pool (10%)</td>
                    <td>10.0%</td>
                    <td>8.5%</td>
                    <td>Administered by Trust</td>
                  </tr>
                  <tr class="table-warning-subtle">
                    <td class="fw-bold">Incoming Round (Series A)</td>
                    <td>0.0%</td>
                    <td class="fw-bold text-navy">21.5%</td>
                    <td>1 Observer Seat</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        }

      }

      <!-- Verification Modal -->
      @if (showVerificationModal && activeStartup()) {
        <app-statutory-verification-modal
          [startup]="activeStartup()!"
          (close)="showVerificationModal = false"
          (verified)="onVerified()">
        </app-statutory-verification-modal>
      }
    </div>
  `
})
export class FounderFundraisingComponent implements OnInit {
  private startupService = inject(StartupService);

  activeStartup = signal<Startup | null>(null);
  isLoading = signal(true);
  showVerificationModal = false;

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    this.startupService.getMyStartups().subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data && res.data.length > 0) {
          this.activeStartup.set(res.data[0]);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  onVerified(): void {
    this.showVerificationModal = false;
    this.loadData();
  }
}
