import { Component, ElementRef, HostListener, Input, inject, signal, DestroyRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationStart } from '@angular/router';
import { filter } from 'rxjs/operators';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../../core/services/auth.service';

@Component({
  selector: 'app-topbar-account-menu',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="position-relative account-menu-wrapper">
      <button
        type="button"
        class="btn account-trigger d-flex align-items-center gap-2 rounded-pill px-2 py-1"
        (click)="toggleMenu()"
        [attr.aria-expanded]="isOpen()"
        aria-haspopup="menu"
        aria-label="Account and profile menu">
        <div class="user-avatar-sm d-flex align-items-center justify-content-center fw-bold text-navy flex-shrink-0">
          {{ getUserInitials() }}
        </div>
        <div class="text-start d-none d-md-block pe-1">
          <div class="text-navy small fw-semibold lh-sm text-truncate" style="max-width: 140px;">
            {{ authService.currentUser()?.fullName || 'Account' }}
          </div>
          <div class="text-muted lh-1" style="font-size: 0.68rem;">
            {{ roleLabel }}
          </div>
        </div>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"
             class="text-slate transition-transform d-none d-md-inline"
             [class.rotate-180]="isOpen()">
          <polyline points="6 9 12 15 18 9"></polyline>
        </svg>
      </button>

      @if (isOpen()) {
        <div class="account-dropdown-panel shadow-lg rounded-4 bg-white border p-2" role="menu">
          <!-- Account Info Header -->
          <div class="px-3 py-2 border-bottom mb-1">
            <div class="fw-bold text-navy small text-truncate">{{ authService.currentUser()?.fullName }}</div>
            <div class="text-slate text-truncate" style="font-size: 0.74rem;">{{ authService.currentUser()?.email }}</div>
            <span class="badge-gold-subtle mt-1 d-inline-block" style="font-size: 0.65rem; padding: 0.15rem 0.55rem;">
              {{ roleLabel }}
            </span>
          </div>

          <!-- Navigation Actions -->
          <a
            [routerLink]="profileRoute"
            class="dropdown-item-custom d-flex align-items-center gap-2 px-3 py-2 rounded-3 text-decoration-none small text-navy"
            role="menuitem"
            (click)="closeMenu()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"></path>
              <circle cx="12" cy="7" r="4"></circle>
            </svg>
            <span>Profile Settings</span>
          </a>

          @if (secondaryRoute && secondaryLabel) {
            <a
              [routerLink]="secondaryRoute"
              class="dropdown-item-custom d-flex align-items-center gap-2 px-3 py-2 rounded-3 text-decoration-none small text-navy"
              role="menuitem"
              (click)="closeMenu()">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect width="20" height="14" x="2" y="5" rx="2"></rect>
                <line x1="2" x2="22" y1="10" y2="10"></line>
              </svg>
              <span>{{ secondaryLabel }}</span>
            </a>
          }

          <a
            [routerLink]="supportRoute"
            class="dropdown-item-custom d-flex align-items-center gap-2 px-3 py-2 rounded-3 text-decoration-none small text-navy"
            role="menuitem"
            (click)="closeMenu()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="12" cy="12" r="10"></circle>
              <path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"></path>
              <path d="M12 17h.01"></path>
            </svg>
            <span>Help & Support</span>
          </a>

          <div class="border-top my-1"></div>

          <button
            type="button"
            class="dropdown-item-custom dropdown-item-danger w-100 d-flex align-items-center gap-2 px-3 py-2 rounded-3 border-0 bg-transparent text-start small text-danger fw-semibold"
            role="menuitem"
            (click)="onLogout()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"></path>
              <polyline points="16 17 21 12 16 7"></polyline>
              <line x1="21" x2="9" y1="12" y2="12"></line>
            </svg>
            <span>Logout</span>
          </button>
        </div>
      }
    </div>
  `,
  styles: [`
    .account-trigger {
      border: 1px solid var(--vb-border);
      background: var(--vb-surface);
      border-radius: var(--vb-radius-sm) !important;
      height: 36px;
      transition: all var(--vb-transition);
    }
    .account-trigger:hover {
      border-color: var(--vb-border-strong);
      background: var(--vb-surface-subtle);
    }
    .user-avatar-sm {
      width: 26px;
      height: 26px;
      border-radius: 50%;
      background-color: var(--vb-accent-tint);
      color: var(--vb-accent) !important;
      border: 1px solid var(--vb-accent-border);
      font-size: 0.72rem;
    }
    .account-dropdown-panel {
      position: absolute;
      top: calc(100% + 8px);
      right: 0;
      width: 248px;
      z-index: 1065;
      border: 1px solid var(--vb-border) !important;
      border-radius: var(--vb-radius-md) !important;
      box-shadow: var(--vb-shadow-md) !important;
      animation: fadeSlideDown 0.14s ease-out;
    }
    .dropdown-item-custom {
      transition: background-color 0.15s ease, color 0.15s ease;
      cursor: pointer;
    }
    .dropdown-item-custom:hover {
      background-color: var(--color-bg-secondary);
      color: var(--color-gold-dark) !important;
    }
    .dropdown-item-danger:hover {
      background-color: rgba(220, 53, 69, 0.08) !important;
      color: #dc3545 !important;
    }
    .transition-transform {
      transition: transform 0.2s ease;
    }
    .rotate-180 {
      transform: rotate(180deg);
    }
    @keyframes fadeSlideDown {
      from { opacity: 0; transform: translateY(-6px); }
      to { opacity: 1; transform: translateY(0); }
    }
  `]
})
export class TopbarAccountMenuComponent {
  @Input() role: 'FOUNDER' | 'INVESTOR' | 'CUSTOMER' | 'ADMIN' = 'FOUNDER';

  authService = inject(AuthService);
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

  get roleLabel(): string {
    switch (this.role) {
      case 'FOUNDER': return 'Founder Portal';
      case 'INVESTOR': return 'Investor Partner';
      case 'CUSTOMER': return 'Enterprise Buyer';
      case 'ADMIN': return 'SuperAdmin';
    }
  }

  get profileRoute(): string {
    switch (this.role) {
      case 'FOUNDER': return '/founder/profile';
      case 'INVESTOR': return '/investor/profile';
      case 'CUSTOMER': return '/customer/profile';
      case 'ADMIN': return '/admin/profile';
    }
  }

  get supportRoute(): string {
    switch (this.role) {
      case 'FOUNDER': return '/founder/support';
      case 'INVESTOR': return '/investor/support';
      case 'CUSTOMER': return '/customer/support';
      case 'ADMIN': return '/admin/settings';
    }
  }

  get secondaryRoute(): string | null {
    switch (this.role) {
      case 'FOUNDER': return '/founder/subscription';
      case 'INVESTOR': return '/investor/portfolio';
      case 'CUSTOMER': return '/customer/saved-products';
      case 'ADMIN': return '/admin/verifications';
    }
  }

  get secondaryLabel(): string | null {
    switch (this.role) {
      case 'FOUNDER': return 'Subscription & Plans';
      case 'INVESTOR': return 'Investment Portfolio';
      case 'CUSTOMER': return 'Saved Products';
      case 'ADMIN': return 'Verification Desk';
    }
  }

  toggleMenu(): void {
    this.isOpen.update(v => !v);
  }

  closeMenu(): void {
    this.isOpen.set(false);
  }

  onLogout(): void {
    this.isOpen.set(false);
    this.authService.logout();
  }

  getUserInitials(): string {
    const name = this.authService.currentUser()?.fullName || 'User';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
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
}
