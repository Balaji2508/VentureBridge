import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-admin-notifications',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="admin-notifications-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">System Broadcasts</span>
          <h1 class="vb-page-title">Platform Broadcasts &amp; Announcements</h1>
          <p class="vb-page-subtitle">Send targeted announcements, statutory alerts, or platform maintenance updates</p>
        </div>
      </div>

      <div class="row g-4">
        <div class="col-lg-6">
          <div class="vb-surface p-4">
            <h5 class="fw-semibold text-navy mb-3">Compose Broadcast Announcement</h5>

            @if (sendSuccess()) {
              <div class="alert alert-success rounded-3 border-0 py-3 mb-3">
                <div class="fw-semibold d-flex align-items-center gap-1">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                  Broadcast Sent Successfully
                </div>
                <div class="small">The message has been pushed to active WebSocket clients and notification inboxes.</div>
              </div>
            }

            <form (ngSubmit)="sendBroadcast()">
              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy">Target Audience</label>
                <select class="form-select" [(ngModel)]="targetAudience" name="targetAudience">
                  <option value="ALL">All Registered Users (Founders, Investors, Buyers)</option>
                  <option value="FOUNDER">Founders Only</option>
                  <option value="INVESTOR">Accredited Investors Only</option>
                  <option value="CUSTOMER">Enterprise Customers Only</option>
                </select>
              </div>

              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy">Announcement Title</label>
                <input type="text" class="form-control" [(ngModel)]="title" name="title" placeholder="e.g. Scheduled Maintenance & Razorpay Upgrade" required />
              </div>

              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy">Announcement Content</label>
                <textarea rows="4" class="form-control" [(ngModel)]="message" name="message" placeholder="Provide full announcement details..." required></textarea>
              </div>

              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy">Action URL (Optional)</label>
                <input type="text" class="form-control" [(ngModel)]="actionLink" name="actionLink" placeholder="/pricing" />
              </div>

              <button type="submit" class="btn btn-gold w-100 py-2 fw-semibold" [disabled]="!title || !message">
                Send Broadcast Notification
              </button>
            </form>
          </div>
        </div>

        <div class="col-lg-6">
          <div class="vb-surface p-4">
            <h5 class="fw-semibold text-navy mb-3">Broadcast History</h5>

            <div class="list-group list-group-flush">
              <div class="list-group-item px-0 py-3 border-bottom" style="border-color: var(--vb-border);">
                <div class="d-flex justify-content-between">
                  <strong class="text-navy small">MCA Verification Compliance Rule Update</strong>
                  <span class="badge bg-primary-subtle text-primary small">Founders</span>
                </div>
                <p class="text-slate small mb-1">Reminder: 21-digit CIN and PAN are required for deal room fundraising.</p>
                <small class="text-muted font-mono" style="font-size: 0.7rem;">Sent 14 Nov 2026</small>
              </div>

              <div class="list-group-item px-0 py-3 border-bottom" style="border-color: var(--vb-border);">
                <div class="d-flex justify-content-between">
                  <strong class="text-navy small">Q4 Deal Room Open for Accredited Angels</strong>
                  <span class="badge bg-success-subtle text-success small">Investors</span>
                </div>
                <p class="text-slate small mb-1">Over 25 high-growth verified startups have opened their rounds.</p>
                <small class="text-muted font-mono" style="font-size: 0.7rem;">Sent 10 Nov 2026</small>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AdminNotificationsComponent {
  targetAudience = 'ALL';
  title = '';
  message = '';
  actionLink = '';
  sendSuccess = signal(false);

  sendBroadcast(): void {
    if (!this.title || !this.message) return;
    this.sendSuccess.set(true);
    setTimeout(() => {
      this.title = '';
      this.message = '';
      this.actionLink = '';
      this.sendSuccess.set(false);
    }, 2500);
  }
}
