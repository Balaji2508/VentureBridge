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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Procurement Notifications</h3>
          <p class="text-slate small mb-0">Updates on RFP responses, scheduled demo reminders, and vendor messages</p>
        </div>
        <div class="mt-3 mt-md-0">
          <button class="btn btn-outline-secondary btn-sm rounded-pill px-3" (click)="notificationService.markAllAsRead()">
            ✓ Mark All Read
          </button>
        </div>
      </div>

      <div class="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
        @if (notificationService.notifications().length === 0) {
          <div class="p-5 text-center text-muted">
            <div class="fs-1 mb-2">🔔</div>
            <h5>No notifications</h5>
            <p class="small">You're up to date on all vendor updates and responses.</p>
          </div>
        } @else {
          <div class="list-group list-group-flush">
            @for (item of notificationService.notifications(); track item.id) {
              <div class="list-group-item p-4 d-flex justify-content-between align-items-center"
                [class.bg-subtle]="!item.isRead">
                <div class="d-flex gap-3 align-items-center">
                  <div class="notification-icon-pill">🔔</div>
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
  `]
})
export class CustomerNotificationsComponent {
  notificationService = inject(NotificationService);
}
