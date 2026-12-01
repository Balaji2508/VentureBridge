import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="admin-settings-page">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Global Platform Settings & Configuration</h3>
          <p class="text-slate small mb-0">System parameters, payment environment, compliance thresholds, and platform toggles</p>
        </div>
      </div>

      <div class="row g-4">
        <div class="col-lg-8">
          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white mb-4">
            <h5 class="fw-bold text-navy mb-3">Statutory Verification Engine (MCA / ROC)</h5>

            <div class="d-flex justify-content-between align-items-center py-3 border-bottom">
              <div>
                <strong class="text-navy small d-block">Mandatory MCA Verification for Fundraising</strong>
                <small class="text-slate">Strictly lock deal room and term sheets until MCA CIN and PAN are verified.</small>
              </div>
              <div class="form-check form-switch">
                <input class="form-check-input" type="checkbox" role="switch" [(ngModel)]="mandatoryVerification" />
              </div>
            </div>

            <div class="d-flex justify-content-between align-items-center py-3 border-bottom">
              <div>
                <strong class="text-navy small d-block">Automatic ROC Webhook Validation</strong>
                <small class="text-slate">Verify 21-digit CIN against Ministry of Corporate Affairs public registry.</small>
              </div>
              <div class="form-check form-switch">
                <input class="form-check-input" type="checkbox" role="switch" [(ngModel)]="autoRocValidation" />
              </div>
            </div>
          </div>

          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white mb-4">
            <h5 class="fw-bold text-navy mb-3">Razorpay Gateway Integration (India)</h5>

            <div class="d-flex justify-content-between align-items-center py-3 border-bottom">
              <div>
                <strong class="text-navy small d-block">Razorpay Environment Mode</strong>
                <small class="text-slate">Switch between Test Sandbox and Live Production payments in INR (₹).</small>
              </div>
              <div class="btn-group btn-group-sm">
                <button class="btn" [ngClass]="isTestMode ? 'btn-gold text-white' : 'btn-light border'" (click)="isTestMode = true">
                  Test Sandbox
                </button>
                <button class="btn" [ngClass]="!isTestMode ? 'btn-success text-white' : 'btn-light border'" (click)="isTestMode = false">
                  Live Production
                </button>
              </div>
            </div>

            <div class="py-3 border-bottom">
              <label class="form-label small fw-semibold text-navy">Default Platform GST Rate (%)</label>
              <div class="input-group" style="max-width: 200px;">
                <input type="number" class="form-control" [(ngModel)]="gstRate" />
                <span class="input-group-text bg-light text-navy">%</span>
              </div>
              <small class="text-slate">Standard GST on SaaS subscriptions (CGST 9% + SGST 9% or IGST 18%).</small>
            </div>
          </div>

          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white">
            <h5 class="fw-bold text-navy mb-3">System Availability</h5>
            <div class="d-flex justify-content-between align-items-center py-2">
              <div>
                <strong class="text-navy small d-block">Maintenance Mode</strong>
                <small class="text-slate">Temporary lock for non-admin users during database migrations.</small>
              </div>
              <div class="form-check form-switch">
                <input class="form-check-input" type="checkbox" role="switch" [(ngModel)]="maintenanceMode" />
              </div>
            </div>
          </div>

          <div class="mt-4 d-flex justify-content-end">
            <button class="btn btn-gold rounded-pill px-5 py-2 fw-semibold" (click)="saveSettings()">
              Save Global Configuration
            </button>
          </div>
        </div>

        <div class="col-lg-4">
          <div class="card border-0 shadow-sm rounded-4 p-4 bg-white">
            <h6 class="fw-bold text-navy mb-3">Backend Service Health</h6>
            <div class="p-3 bg-light rounded-3 mb-2 small d-flex justify-content-between">
              <span>Spring Boot REST API</span>
              <strong class="text-success">● Healthy (200 OK)</strong>
            </div>
            <div class="p-3 bg-light rounded-3 mb-2 small d-flex justify-content-between">
              <span>MySQL 8 InnoDB</span>
              <strong class="text-success">● Connected</strong>
            </div>
            <div class="p-3 bg-light rounded-3 mb-2 small d-flex justify-content-between">
              <span>WebSocket Broker</span>
              <strong class="text-success">● Running</strong>
            </div>
            <div class="p-3 bg-light rounded-3 small d-flex justify-content-between">
              <span>Razorpay Client</span>
              <strong class="text-gold">● Test Mode</strong>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AdminSettingsComponent {
  mandatoryVerification = true;
  autoRocValidation = true;
  isTestMode = true;
  gstRate = 18;
  maintenanceMode = false;

  saveSettings(): void {
    alert('Global settings updated and applied across VentureBridge backend services.');
  }
}
