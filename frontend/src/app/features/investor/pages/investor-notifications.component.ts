import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService } from '../../../core/services/notification.service';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-investor-notifications',
  standalone: true,
  imports: [CommonModule, IstDatePipe],
  template: `
    <div class="investor-notifications-page">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Deal Room Notifications</h3>
          <p class="text-slate small mb-0">Alerts on pitch deck approvals, founder meeting requests, and new verified deals</p>
        </div>
        <div class="mt-3 mt-md-0 d-flex gap-2">
          <button class="btn btn-outline-secondary btn-sm rounded-pill px-3" (click)="markAllAsRead()">
            ✓ Mark All Read
          </button>
        </div>
      </div>

      <div class="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
        @if (notificationService.notifications().length === 0) {
          <div class="p-5 text-center text-muted">
            <div class="fs-1 mb-2">🔔</div>
            <h5>No notifications right now</h5>
            <p class="small mb-0">You're all caught up with your investment deal alerts!</p>
          </div>
        } @else {
          <div class="list-group list-group-flush">
            @for (item of notificationService.notifications(); track item.id) {
              <div
                class="list-group-item p-4 d-flex justify-content-between align-items-center transition-all"
                [class.bg-subtle]="!item.isRead"
                style="border-color: var(--border-light);">
                <div class="d-flex gap-3 align-items-center">
                  <div class="notification-icon-pill" [class.unread]="!item.isRead">
                    {{ getIcon(item.notificationType || item.type) }}
                  </div>
                  <div>
                    <h6 class="fw-bold text-navy mb-1">{{ item.title }}</h6>
                    <p class="text-slate small mb-1">{{ item.message }}</p>
                    <small class="text-muted" style="font-size: 0.72rem;">{{ item.createdAt | istDate:'datetime' }}</small>
                  </div>
                </div>
                <div class="d-flex align-items-center gap-2">
                  @if (!item.isRead) {
                    <button class="btn btn-sm btn-link text-gold p-0 text-decoration-none" (click)="notificationService.markAsRead(item.id)">
                      Mark Read
                    </button>
                  }
                  <button class="btn btn-sm text-danger p-0 border-0 ms-2" (click)="notificationService.deleteNotification(item.id)">
                    ✕
                  </button>
                </div>
              </div>
            }
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .notification-icon-pill {
      width: 40px;
      height: 40px;
      border-radius: 50%;
      background: var(--color-bg-secondary);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.15rem;
    }
    .notification-icon-pill.unread {
      background: rgba(16, 185, 129, 0.15);
      border: 1px solid #10B981;
    }
  `]
})
export class InvestorNotificationsComponent {
  notificationService = inject(NotificationService);

  getIcon(type?: string): string {
    switch (type) {
      case 'APPOINTMENT': return '📅';
      case 'VERIFICATION': return '🛡️';
      case 'PITCH': return '📊';
      default: return '🔔';
    }
  }

  markAllAsRead(): void {
    this.notificationService.markAllAsRead();
  }
}
