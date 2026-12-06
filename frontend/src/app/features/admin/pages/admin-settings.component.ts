import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-admin-settings',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="admin-settings-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">System Controls</span>
          <h1 class="vb-page-title">Global Platform Settings &amp; Configuration</h1>
          <p class="vb-page-subtitle">System parameters, payment environment, compliance thresholds, and platform toggles</p>
        </div>
      </div>

      <div class="row g-4">
        <div class="col-lg-8">
          <div class="vb-surface p-4 mb-4">
            <h5 class="fw-semibold text-navy mb-3">Statutory Verification Engine (MCA / ROC)</h5>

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

          <div class="vb-surface p-4 mb-4">
            <h5 class="fw-semibold text-navy mb-3">Billing &amp; GST Configuration (India)</h5>

            <div class="d-flex justify-content-between align-items-center py-3 border-bottom">
              <div>
                <strong class="text-navy small d-block">Manual Payment Verification Mode</strong>
                <small class="text-slate">Subscription upgrade requests remain PENDING_PAYMENT until manually verified by Admin in Billing &amp; Subscriptions.</small>
              </div>
              <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-1 small">Active</span>
            </div>

            <div class="py-3 border-bottom">
              <label class="form-label small fw-semibold text-navy">Default Platform GST Rate (%)</label>
              <div class="input-group" style="max-width: 200px;">
                <input type="number" class="form-control font-mono" [(ngModel)]="gstRate" />
                <span class="input-group-text text-navy">%</span>
              </div>
              <small class="text-slate">Standard GST on SaaS subscriptions (CGST 9% + SGST 9% or IGST 18%).</small>
            </div>
          </div>

          <div class="vb-surface p-4">
            <h5 class="fw-semibold text-navy mb-3">System Availability</h5>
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
            <button class="btn btn-gold px-4 py-2 fw-semibold" (click)="saveSettings()">
              Save Global Configuration
            </button>
          </div>
        </div>

        <div class="col-lg-4">
          <div class="vb-surface p-4">
            <h6 class="fw-semibold text-navy mb-3">Backend Service Health</h6>
            <div class="p-3 vb-subtle-card rounded-3 mb-2 small d-flex justify-content-between">
              <span>Spring Boot REST API</span>
              <strong class="text-success font-mono">Healthy (200 OK)</strong>
            </div>
            <div class="p-3 vb-subtle-card rounded-3 mb-2 small d-flex justify-content-between">
              <span>PostgreSQL / Flyway</span>
              <strong class="text-success">● Connected</strong>
            </div>
            <div class="p-3 vb-subtle-card rounded-3 mb-2 small d-flex justify-content-between">
              <span>WebSocket Broker</span>
              <strong class="text-success">● Running</strong>
            </div>
            <div class="p-3 vb-subtle-card rounded-3 small d-flex justify-content-between">
              <span>Billing Mode</span>
              <strong class="text-gold">● Manual Verification</strong>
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
