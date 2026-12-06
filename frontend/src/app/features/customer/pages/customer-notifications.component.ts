import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NotificationService } from '../../../core/services/notification.service';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-customer-notifications',
  standalone: true,
  imports: [CommonModule, IstDatePipe],
  template: `
    <div class="customer-notifications-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Activity Feed</span>
          <h1 class="vb-page-title">Procurement Notifications</h1>
          <p class="vb-page-subtitle">Updates on RFP responses, scheduled demo reminders, and vendor messages</p>
        </div>
        <div>
          <button class="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-1" (click)="notificationService.markAllAsRead()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
            Mark All Read
          </button>
        </div>
      </div>

      <div class="vb-surface overflow-hidden">
        @if (notificationService.notifications().length === 0) {
          <div class="vb-empty-state">
            <div class="vb-empty-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
            </div>
            <h5 class="fw-semibold text-navy mb-1">No notifications</h5>
            <p class="text-slate small mb-0">You're up to date on all vendor updates and responses.</p>
          </div>
        } @else {
          <div class="list-group list-group-flush">
            @for (item of notificationService.notifications(); track item.id) {
              <div class="list-group-item p-4 d-flex justify-content-between align-items-center"
                [class.bg-subtle]="!item.isRead"
                style="border-color: var(--vb-border);">
                <div class="d-flex gap-3 align-items-center">
                  <div class="notification-icon-pill">
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>
                  </div>
                  <div>
                    <h6 class="fw-semibold text-navy mb-1">{{ item.title }}</h6>
                    <p class="text-slate small mb-1">{{ item.message }}</p>
                    <small class="text-muted font-mono" style="font-size: 0.72rem;">{{ item.createdAt | istDate:'datetime' }}</small>
                  </div>
                </div>
                <div class="d-flex align-items-center gap-2">
                  @if (!item.isRead) {
                    <button class="btn btn-sm btn-link text-gold p-0 text-decoration-none fw-medium" (click)="notificationService.markAsRead(item.id)">
                      Mark Read
                    </button>
                  }
                  <button class="btn btn-sm text-danger p-1 border-0 ms-2" (click)="notificationService.deleteNotification(item.id)" title="Delete">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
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
  `]
})
export class CustomerNotificationsComponent {
  notificationService = inject(NotificationService);
}
