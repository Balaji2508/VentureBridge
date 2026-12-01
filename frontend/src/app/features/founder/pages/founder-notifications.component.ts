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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Notifications & System Alerts</h3>
          <p class="text-slate small mb-0">Track real-time statutory review updates, meeting confirmations, and platform activities</p>
        </div>
        <div class="mt-3 mt-md-0 d-flex gap-2">
          @if (notificationService.unreadCount() > 0) {
            <button class="btn btn-gold btn-sm px-3 py-1" (click)="notificationService.markAllAsRead()">
              Mark All as Read
            </button>
          }
        </div>
      </div>

      <div class="card border-0 shadow-sm rounded-4 p-4 bg-white">
        @if (notificationService.notifications().length === 0) {
          <div class="text-center py-5 text-muted">
            <div class="fs-1 mb-2">🔔</div>
            <p>No notifications at this time.</p>
          </div>
        } @else {
          <div class="d-flex flex-column gap-3">
            @for (item of notificationService.notifications(); track item.id) {
              <div
                class="p-3 rounded-4 border d-flex justify-content-between align-items-center transition-all"
                [style.background-color]="!item.isRead ? 'rgba(197, 138, 40, 0.05)' : '#ffffff'"
                [style.border-color]="!item.isRead ? 'rgba(197, 138, 40, 0.3)' : 'var(--border-light)'">

                <div class="d-flex align-items-start gap-3">
                  <div class="fs-4">{{ getNotificationIcon(item.notificationType || item.type) }}</div>
                  <div>
                    <div class="d-flex align-items-center gap-2">
                      <h6 class="fw-bold text-navy mb-1">{{ item.title }}</h6>
                      @if (!item.isRead) {
                        <span class="badge bg-gold text-white rounded-pill px-2 py-0" style="font-size: 0.65rem;">NEW</span>
                      }
                    </div>
                    <p class="text-slate small mb-1">{{ item.message }}</p>
                    <span class="text-muted" style="font-size: 0.72rem;">{{ item.createdAt | istDate:'datetime' }}</span>
                  </div>
                </div>

                <div class="d-flex gap-2">
                  @if (!item.isRead) {
                    <button class="btn btn-sm btn-outline-secondary py-1 px-2 rounded-pill" (click)="notificationService.markAsRead(item.id)">
                      Mark Read
                    </button>
                  }
                  <button class="btn btn-sm btn-link text-danger p-1" title="Delete notification" (click)="notificationService.deleteNotification(item.id)">
                    ✕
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
      case 'VERIFICATION': return '🛡️';
      case 'APPOINTMENT': return '📅';
      case 'PAYMENT': return '💳';
      case 'MESSAGE': return '💬';
      default: return '📢';
    }
  }
}
