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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Fundraising & Deal Room</h3>
          <p class="text-slate small mb-0">Manage capital rounds, valuation parameters, and institutional term sheets</p>
        </div>
      </div>

      @if (isLoading()) {
        <div class="text-center py-5">
          <div class="spinner-border text-gold" role="status"></div>
        </div>
      } @else if (!activeStartup()) {
        <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white">
          <p class="text-slate mb-3">Please register a startup before managing fundraising terms.</p>
          <a routerLink="/founder/startups" class="btn btn-gold btn-sm mx-auto">Register Startup</a>
        </div>
      } @else {

        <!-- RESTRICTION GUARD: IF NOT VERIFIED -->
        @if (activeStartup()!.verificationStatus !== 'VERIFIED') {
          <div class="card border-0 shadow-lg rounded-5 p-4 p-md-5 bg-white text-center mb-4" style="border-top: 5px solid #C58A28 !important;">
            <div class="fs-1 mb-2">🔒</div>
            <div class="badge bg-warning-subtle text-warning-emphasis border border-warning-subtle rounded-pill px-3 py-1 mb-2">
              Status: {{ activeStartup()!.verificationStatus }}
            </div>
            <h3 class="fw-bold text-navy mb-2">Fundraising Room & Term Sheet Locked</h3>
            <p class="text-slate small mx-auto mb-4" style="max-width: 620px; line-height: 1.7;">
              Pursuant to Indian statutory regulations (Ministry of Corporate Affairs & Income Tax Act), startups must possess verified legal entity documentation (MCA CIN/LLPIN and Company PAN) before publishing valuation caps, issuing term sheets, or receiving angel commitments.
            </p>
            <div class="d-flex justify-content-center gap-2">
              <button class="btn btn-gold px-4 py-2" (click)="showVerificationModal = true">
                Submit Statutory Verification Documents
              </button>
              <a routerLink="/founder/verification" class="btn btn-outline-navy px-4 py-2">
                Check Verification Desk
              </a>
            </div>
          </div>
        } @else {
          <!-- VERIFIED: ACTIVE FUNDRAISING SUITE -->
          <div class="alert alert-success rounded-4 p-3 mb-4 d-flex align-items-center gap-3 border-0 bg-success-subtle text-success">
            <span class="fs-4">✓</span>
            <div>
              <strong class="d-block">MCA Verified Entity: Eligible for Public Fundraising</strong>
              <span class="small">CIN: {{ activeStartup()!.cinLlpin }} • PAN: {{ activeStartup()!.companyPan }}</span>
            </div>
          </div>

          <!-- Active Round Metrics -->
          <div class="row g-3 mb-4">
            <div class="col-md-3 col-6">
              <div class="card border-0 shadow-sm rounded-4 p-3 bg-white">
                <span class="text-slate small">Target Round</span>
                <h4 class="fw-bold text-navy mb-0 mt-1">{{ activeStartup()!.fundingAmountRequired | inrCurrency }}</h4>
                <span class="text-muted small">{{ activeStartup()!.fundingStage || 'Seed Round' }}</span>
              </div>
            </div>
            <div class="col-md-3 col-6">
              <div class="card border-0 shadow-sm rounded-4 p-3 bg-white">
                <span class="text-slate small">Valuation Cap</span>
                <h4 class="fw-bold text-gold mb-0 mt-1">{{ (activeStartup()!.valuation || 150000000) | inrCurrency }}</h4>
                <span class="text-muted small">Pre-Money</span>
              </div>
            </div>
            <div class="col-md-3 col-6">
              <div class="card border-0 shadow-sm rounded-4 p-3 bg-white">
                <span class="text-slate small">Min. Ticket Size</span>
                <h4 class="fw-bold text-navy mb-0 mt-1">₹10 Lakhs</h4>
                <span class="text-muted small">Per Syndicate / Angel</span>
              </div>
            </div>
            <div class="col-md-3 col-6">
              <div class="card border-0 shadow-sm rounded-4 p-3 bg-white">
                <span class="text-slate small">Securities Offered</span>
                <h4 class="fw-bold text-navy mb-0 mt-1">CCPS</h4>
                <span class="text-muted small">Compulsory Convertible</span>
              </div>
            </div>
          </div>

          <!-- Term Sheet Overview -->
          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white mb-4">
            <h5 class="fw-bold text-navy mb-3">Live Term Sheet & Dilution Model</h5>
            <div class="table-responsive">
              <table class="table table-bordered align-middle small mb-0">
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
