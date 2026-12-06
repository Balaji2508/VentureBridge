import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../core/services/auth.service';
import { AccountNameCardComponent } from '../../../shared/components/account-name-card/account-name-card.component';

@Component({
  selector: 'app-admin-profile',
  standalone: true,
  imports: [CommonModule, AccountNameCardComponent],
  template: `
    <div class="admin-profile-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Admin Credentials</span>
          <h1 class="vb-page-title">SuperAdmin Credentials &amp; Security</h1>
          <p class="vb-page-subtitle">Administrator identity, platform governance keys, and audit trail credentials</p>
        </div>
      </div>

      <app-account-name-card></app-account-name-card>

      <div class="row g-4">
        <div class="col-lg-8">
          <div class="vb-surface p-4">
            <h5 class="fw-semibold text-navy mb-3">Administrator Account &amp; Governance Details</h5>

            <div class="row g-3 mb-4">
              <div class="col-md-6">
                <label class="form-label small fw-semibold text-navy">Administrative Email</label>
                <input type="email" class="form-control" [value]="authService.currentUser()?.email || ''" readonly />
              </div>
              <div class="col-md-6">
                <label class="form-label small fw-semibold text-navy">Assigned Governance Role</label>
                <input type="text" class="form-control font-monospace" value="SUPERADMIN (Full Access)" readonly />
              </div>
            </div>

            <h6 class="fw-semibold text-navy mb-3">Security &amp; 2-Factor Authentication</h6>
            <div class="p-3 vb-subtle-card rounded-3 d-flex justify-content-between align-items-center">
              <div>
                <strong class="text-navy small d-block">Two-Factor Authentication (TOTP)</strong>
                <small class="text-slate">Mandatory for all SuperAdmin accounts accessing ROC / MCA records.</small>
              </div>
              <span class="badge bg-success-subtle text-success border border-success-subtle small px-3 py-2 d-inline-flex align-items-center gap-1">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                2FA Enforced
              </span>
            </div>
          </div>
        </div>

        <div class="col-lg-4">
          <div class="vb-surface p-4">
            <h6 class="fw-semibold text-navy mb-3">Governance Console Security</h6>
            <div class="p-3 vb-subtle-card rounded-3 mb-3 small">
              <div class="text-muted mb-1">Session Protocol</div>
              <div class="font-monospace fw-semibold text-navy mb-2">JWT HS-512 + Refresh Tokens</div>

              <div class="text-muted mb-1">IP Whitelisting</div>
              <div class="fw-semibold text-success mb-2">Enabled (VPN Protected)</div>

              <div class="text-muted mb-1">Audit Ledger</div>
              <div class="fw-semibold text-navy">Immutable SQL Log</div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AdminProfileComponent {
  authService = inject(AuthService);
}
