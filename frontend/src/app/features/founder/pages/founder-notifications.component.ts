import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService } from '../../../core/services/notification.service';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-founder-notifications',
  standalone: true,
  imports: [CommonModule, IstDatePipe],
  template: `
    <div class="founder-notifications-page">
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Activity Feed</div>
          <h1 class="vb-page-title">Notifications &amp; System Alerts</h1>
          <p class="vb-page-subtitle">Track real-time statutory review updates, meeting confirmations, and platform activities</p>
        </div>
        <div class="d-flex gap-2">
          @if (notificationService.unreadCount() > 0) {
            <button type="button" class="btn btn-gold btn-sm" (click)="notificationService.markAllAsRead()">
              Mark All Read
            </button>
          }
        </div>
      </div>

      <div class="vb-surface p-4">
        @if (notificationService.notifications().length === 0) {
          <div class="vb-empty-state border-0">
            <div class="vb-kpi-icon vb-kpi-icon-gold mx-auto mb-3">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
            </div>
            <h5 class="fw-semibold text-navy mb-1">All Caught Up</h5>
            <p class="text-slate small mb-0">No notifications at this time.</p>
          </div>
        } @else {
          <div class="d-flex flex-column gap-2">
            @for (item of notificationService.notifications(); track item.id) {
              <div
                class="p-3 rounded-3 border d-flex justify-content-between align-items-center"
                [class.vb-subtle-card]="!item.isRead">

                <div class="d-flex align-items-start gap-3">
                  <div class="vb-kpi-icon vb-kpi-icon-navy" style="width: 34px; height: 34px;">
                    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/></svg>
                  </div>
                  <div>
                    <div class="d-flex align-items-center gap-2">
                      <h6 class="fw-semibold text-navy mb-1">{{ item.title }}</h6>
                      @if (!item.isRead) {
                        <span class="badge-gold-subtle py-0 px-2" style="font-size: 0.64rem;">NEW</span>
                      }
                    </div>
                    <p class="text-slate small mb-1">{{ item.message }}</p>
                    <span class="text-muted tabular-nums" style="font-size: 0.72rem;">{{ item.createdAt | istDate:'datetime' }}</span>
                  </div>
                </div>

                <div class="d-flex gap-2">
                  @if (!item.isRead) {
                    <button type="button" class="btn btn-sm btn-pill-subtle" (click)="notificationService.markAsRead(item.id)">
                      Mark Read
                    </button>
                  }
                  <button type="button" class="btn btn-sm btn-link text-danger p-1" title="Delete notification" (click)="notificationService.deleteNotification(item.id)">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                  </button>
                </div>

              </div>
            }
          </div>
        }
      </div>
    </div>
  `
})
export class FounderNotificationsComponent {
  notificationService = inject(NotificationService);

  getNotificationIcon(type?: string): string {
    switch (type) {
      case 'VERIFICATION': return 'VER';
      case 'APPOINTMENT': return 'APT';
      case 'PAYMENT': return 'PAY';
      case 'MESSAGE': return 'MSG';
      default: return 'SYS';
    }
  }
}
