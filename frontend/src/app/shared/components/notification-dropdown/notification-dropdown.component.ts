import { Component, DestroyRef, ElementRef, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { NavigationStart, Router, RouterModule } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NotificationService } from '../../../core/services/notification.service';
import { AuthService } from '../../../core/services/auth.service';
import { AppNotification } from '../../../core/models/notification.models';
import { IstDatePipe } from '../../pipes/ist-date.pipe';

@Component({
  selector: 'app-notification-dropdown',
  standalone: true,
  imports: [CommonModule, RouterModule, IstDatePipe],
  template: `
    <div class="position-relative notification-wrapper">
      <!-- Bell trigger button -->
      <button
        type="button"
        class="btn btn-bell position-relative d-flex align-items-center justify-content-center"
        (click)="toggleOpen()"
        [attr.aria-expanded]="isOpen()"
        aria-haspopup="menu"
        aria-label="View notifications">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path>
          <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>
        </svg>

        @if (notificationService.unreadCount() > 0) {
          <span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger border border-light">
            {{ notificationService.unreadCount() > 99 ? '99+' : notificationService.unreadCount() }}
          </span>
        }
      </button>

      <!-- Dropdown panel -->
      @if (isOpen()) {
        <div
          class="notification-panel shadow-lg rounded-4 p-3 bg-white border"
          role="menu"
          aria-label="Notifications panel">
          <div class="d-flex align-items-center justify-content-between pb-2 mb-2 border-bottom">
            <div class="d-flex align-items-center gap-2">
              <span class="fw-bold text-navy">Notifications</span>
              <span class="badge rounded-pill bg-light text-navy border" style="font-size: 0.7rem;">
                {{ notificationService.unreadCount() }} unread
              </span>
            </div>
            @if (notificationService.unreadCount() > 0) {
              <button
                type="button"
                class="btn btn-link btn-sm text-decoration-none p-0 text-gold fw-semibold"
                (click)="markAllAsRead()">
                Mark all read
              </button>
            }
          </div>

          <!-- Notification List -->
          <div class="notification-list" style="max-height: 360px; overflow-y: auto;">
            @if (notificationService.notifications().length === 0) {
              <div class="text-center py-4 text-muted">
                <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" class="mb-2 text-slate opacity-50">
                  <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"></path>
                  <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"></path>
                </svg>
                <p class="small mb-0">No notifications yet</p>
              </div>
            }

            @for (item of notificationService.notifications(); track item.id) {
              <div
                class="notification-item p-2 mb-2 rounded-3 transition-all"
                [class.unread]="!item.isRead"
                role="menuitem"
                tabindex="0"
                (click)="onNotificationClick(item)"
                (keydown.enter)="onNotificationClick(item)">
                <div class="d-flex justify-content-between align-items-start gap-2">
                  <div class="flex-grow-1">
                    <div class="d-flex align-items-center gap-2 mb-1">
                      <span class="badge rounded-pill text-uppercase"
                        [ngClass]="getTypeBadgeClass(item.notificationType || item.type)"
                        style="font-size: 0.62rem; letter-spacing: 0.04em;">
                        {{ (item.notificationType || item.type || 'SYSTEM') }}
                      </span>
                      @if (!item.isRead) {
                        <span class="dot-unread" title="Unread"></span>
                      }
                    </div>
                    <div class="fw-semibold small text-navy lh-sm mb-1">{{ item.title }}</div>
                    <p class="mb-1 text-slate small lh-sm">{{ item.message }}</p>
                    <span class="text-muted" style="font-size: 0.7rem;">{{ item.createdAt | istDate:'datetime' }}</span>
                  </div>

                  <button
                    type="button"
                    class="btn btn-sm btn-link text-muted p-1 opacity-50 hover-opacity-100"
                    title="Delete notification"
                    aria-label="Delete notification"
                    (click)="$event.stopPropagation(); deleteNotification(item.id)">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <line x1="18" y1="6" x2="6" y2="18"></line>
                      <line x1="6" y1="6" x2="18" y2="18"></line>
                    </svg>
                  </button>
                </div>
              </div>
            }
          </div>

          <!-- Footer Link to Full Notification History -->
          <div class="pt-2 mt-1 border-top d-flex justify-content-between align-items-center">
            <a
              [routerLink]="getNotificationsHistoryRoute()"
              (click)="closeDropdown()"
              class="small text-decoration-none fw-semibold text-navy hover-gold">
              View notification history →
            </a>
            <button
              type="button"
              class="btn btn-link btn-sm text-decoration-none text-muted p-0 small"
              (click)="closeDropdown()">
              Close
            </button>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .btn-bell {
      width: 36px;
      height: 36px;
      border-radius: var(--vb-radius-sm);
      border: 1px solid var(--vb-border);
      background: var(--vb-surface);
      color: var(--vb-ink);
      padding: 0;
      transition: all var(--vb-transition);
    }
    .btn-bell:hover {
      background: var(--vb-surface-subtle);
      border-color: var(--vb-border-strong);
      color: var(--vb-accent);
    }
    .notification-panel {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      width: 360px;
      max-width: calc(100vw - 24px);
      z-index: 1065;
      border: 1px solid var(--vb-border) !important;
      border-radius: var(--vb-radius-md) !important;
      box-shadow: var(--vb-shadow-md) !important;
      animation: fadeIn 0.14s ease-out;
    }
    .notification-item {
      cursor: pointer;
      background: var(--color-card-primary);
      border: 1px solid transparent;
    }
    .notification-item:hover {
      background: var(--color-bg-subtle);
      border-color: var(--border-light);
    }
    .notification-item.unread {
      background: rgba(197, 138, 40, 0.07);
      border-color: rgba(197, 138, 40, 0.22);
    }
    .dot-unread {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: var(--color-gold);
      display: inline-block;
    }
    .hover-gold:hover {
      color: var(--color-gold) !important;
    }
    @keyframes fadeIn {
      from { opacity: 0; transform: translateY(-5px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class NotificationDropdownComponent {
  notificationService = inject(NotificationService);
  private authService = inject(AuthService);
  private elementRef = inject(ElementRef<HTMLElement>);
  private router = inject(Router);
  private destroyRef = inject(DestroyRef);

  isOpen = signal(false);

  constructor() {
    this.router.events
      .pipe(
        filter((event) => event instanceof NavigationStart),
        takeUntilDestroyed(this.destroyRef)
      )
      .subscribe(() => {
        this.isOpen.set(false);
      });
  }

  toggleOpen(): void {
    this.isOpen.update(v => !v);
  }

  closeDropdown(): void {
    this.isOpen.set(false);
  }

  markAllAsRead(): void {
    this.notificationService.markAllAsRead();
  }

  deleteNotification(id: number): void {
    this.notificationService.deleteNotification(id);
  }

  onNotificationClick(item: AppNotification): void {
    if (!item.isRead) {
      this.notificationService.markAsRead(item.id);
    }
    this.isOpen.set(false);
    const targetRoute = this.resolveNotificationRoute(item);
    if (targetRoute) {
      this.router.navigateByUrl(targetRoute);
    }
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    if (!this.isOpen()) return;
    const target = event.target as Node | null;
    if (target && !this.elementRef.nativeElement.contains(target)) {
      this.isOpen.set(false);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.isOpen()) {
      this.isOpen.set(false);
    }
  }

  @HostListener('window:scroll')
  onWindowScroll(): void {
    if (this.isOpen()) {
      this.isOpen.set(false);
    }
  }

  getNotificationsHistoryRoute(): string {
    const role = this.getCleanRole();
    switch (role) {
      case 'ADMIN': return '/admin/notifications';
      case 'INVESTOR': return '/investor/notifications';
      case 'CUSTOMER': return '/customer/notifications';
      default: return '/founder/notifications';
    }
  }

  getTypeBadgeClass(type?: string): string {
    switch ((type || '').toUpperCase()) {
      case 'VERIFICATION':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'PITCH_REQUEST':
      case 'PITCH_UPDATE':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      case 'APPOINTMENT':
        return 'bg-primary-subtle text-primary border border-primary-subtle';
      case 'ENQUIRY':
        return 'bg-info-subtle text-info-emphasis border border-info-subtle';
      default:
        return 'bg-light text-navy border';
    }
  }

  private getCleanRole(): string {
    return (this.authService.userRole() || 'FOUNDER').replace('ROLE_', '').toUpperCase();
  }

  private resolveNotificationRoute(item: AppNotification): string {
    const role = this.getCleanRole();
    const rawLink = (item.actionLink || item.actionUrl || '').trim();
    const notifType = (item.notificationType || item.type || '').toUpperCase();

    if (rawLink && rawLink !== '/enquiries' && !rawLink.includes('/messages')) {
      if (rawLink.startsWith('/founder/pitch-deck') || rawLink.startsWith('/founder/pitch-desk') || rawLink.startsWith('/founder/appointments')) {
        return role === 'FOUNDER' ? '/founder/ideas-meetings' : this.getNotificationsHistoryRoute();
      }
      if (rawLink.startsWith('/investor/pitch-requests') || rawLink.startsWith('/investor/appointments')) {
        return role === 'INVESTOR' ? '/investor/meetings' : this.getNotificationsHistoryRoute();
      }
      if (role === 'FOUNDER' && rawLink.startsWith('/founder')) return rawLink;
      if (role === 'INVESTOR' && rawLink.startsWith('/investor')) return rawLink;
      if (role === 'CUSTOMER' && rawLink.startsWith('/customer')) return rawLink;
      if (role === 'ADMIN' && rawLink.startsWith('/admin')) return rawLink;
    }

    if (notifType === 'VERIFICATION') {
      return role === 'ADMIN' ? '/admin/verifications' : '/founder/verification';
    }
    if (notifType.includes('PITCH')) {
      return role === 'INVESTOR' ? '/investor/meetings' : '/founder/ideas-meetings';
    }
    if (notifType === 'APPOINTMENT') {
      if (role === 'INVESTOR') return '/investor/meetings';
      if (role === 'CUSTOMER') return '/customer/demos';
      if (role === 'ADMIN') return '/admin/appointments';
      return '/founder/ideas-meetings';
    }
    if (notifType === 'ENQUIRY') {
      return role === 'CUSTOMER' ? '/customer/enquiries' : '/founder/products';
    }
    return this.getNotificationsHistoryRoute();
  }
}
