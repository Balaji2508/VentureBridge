import { Component, Input, Output, EventEmitter, HostListener, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs/operators';
import { Subscription } from 'rxjs';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { SidebarService } from './sidebar.service';
import { NavItem, RoleNavConfig } from './nav.models';
import { SIDEBAR_ICONS } from './sidebar-icons';
import { AuthService } from '../../../core/services/auth.service';
import { BrandLogoComponent } from '../brand-logo/brand-logo.component';

@Component({
  selector: 'app-sidebar',
  standalone: true,
  imports: [CommonModule, RouterModule, BrandLogoComponent],
  template: `
    <aside
      class="vb-sidebar d-flex flex-column"
      [class.collapsed]="isCollapsed"
      [class.mobile-open]="sidebarService.isMobileOpen()"
      (mouseenter)="onMouseEnter()"
      (mouseleave)="onMouseLeave()"
      (touchstart)="onTouchStart()">

      <!-- SIDEBAR HEADER (Logo is purely visual branding; clicking does NOT navigate) -->
      <div class="sidebar-header border-bottom d-flex align-items-center px-2 px-lg-3">
        @if (!isCollapsed) {
          <div class="d-flex align-items-center justify-content-between w-100 min-w-0">
            <div class="d-flex align-items-center gap-1 flex-grow-1 min-w-0" title="VentureBridge Platform">
              <app-brand-logo size="sm" [isLink]="false" [showText]="true" [showTagline]="false"></app-brand-logo>
              <span
                class="badge text-uppercase fw-bold rounded-pill flex-shrink-0 ms-1"
                [style.color]="config.badgeColor"
                [style.background-color]="config.badgeBg"
                style="font-size: 0.52rem; letter-spacing: 0.03em; padding: 0.22rem 0.42rem;">
                {{ config.roleBadgeText }}
              </span>
            </div>

            <!-- Mobile Drawer Close Button (< 992px only) -->
            <button
              type="button"
              class="btn-close d-lg-none flex-shrink-0 ms-2"
              (click)="sidebarService.closeMobile()"
              aria-label="Close navigation menu">
            </button>
          </div>
        } @else {
          <!-- Minimized Header: Centered Logo Mark Only (No toggle buttons) -->
          <div class="d-flex align-items-center justify-content-center w-100 px-0">
            <div class="compact-logo d-flex align-items-center justify-content-center" title="VentureBridge">
              <app-brand-logo size="sm" [isLink]="false" [showText]="false" [showTagline]="false"></app-brand-logo>
            </div>
          </div>
        }
      </div>

      <!-- NAVIGATION ITEMS LIST -->
      <div class="sidebar-nav flex-grow-1 overflow-y-auto px-2 py-3">
        <ul class="nav flex-column gap-1 list-unstyled mb-0">
          @for (item of config.items; track item.label) {
            <li class="nav-item">

              @if (item.children && item.children.length > 0) {
                <!-- Expandable Parent Group (e.g. Management) -->
                <div class="nav-group-wrapper">
                  <button
                    type="button"
                    class="btn w-100 nav-link-custom nav-link-parent d-flex align-items-center rounded-3 text-start border-0 bg-transparent"
                    [class.gap-3]="!isCollapsed"
                    [class.px-3]="!isCollapsed"
                    [class.py-2]="true"
                    [class.justify-content-center]="isCollapsed"
                    [class.active-parent]="isChildRouteActive(item)"
                    [class.group-open]="isGroupExpanded(item.label)"
                    [attr.title]="item.label"
                    (click)="toggleGroup(item.label)">

                    <div class="nav-icon-wrap position-relative flex-shrink-0 d-flex align-items-center justify-content-center">
                      <div class="nav-icon d-flex align-items-center justify-content-center" [innerHTML]="getIconSvg(item.icon)"></div>
                      @if (isCollapsed && hasPendingChildren(item)) {
                        <span class="mini-status-dot bg-danger" title="Pending Action Required"></span>
                      }
                    </div>

                    @if (!isCollapsed) {
                      <span class="nav-label text-truncate flex-grow-1 fw-semibold">{{ item.label }}</span>

                      <div class="nav-chevron flex-shrink-0 d-flex align-items-center justify-content-center ms-auto" [class.rotated]="isGroupExpanded(item.label)">
                        <div class="nav-icon" style="width: 14px; height: 14px;" [innerHTML]="getIconSvg('chevron-down')"></div>
                      </div>
                    }
                  </button>

                  <!-- Nested Child Links -->
                  @if (!isCollapsed && isGroupExpanded(item.label)) {
                    <ul class="nav flex-column gap-1 list-unstyled ps-3 pe-1 py-1 submenu-list">
                      @for (child of item.children; track child.label) {
                        <li class="nav-item">
                          <a
                            [routerLink]="child.route"
                            routerLinkActive="active"
                            [routerLinkActiveOptions]="{ exact: isExactRoute(child.route) }"
                            class="nav-link-custom nav-submenu-link d-flex align-items-center rounded-3 text-decoration-none px-3 py-1-5 gap-2"
                            [attr.title]="child.label"
                            (click)="onItemClick(child)">

                            @if (child.icon) {
                              <div class="nav-icon d-flex align-items-center justify-content-center flex-shrink-0" style="width: 16px; height: 16px;" [innerHTML]="getIconSvg(child.icon)"></div>
                            } @else {
                              <div class="submenu-dot flex-shrink-0"></div>
                            }
                            <span class="nav-label text-truncate flex-grow-1 small">{{ child.label }}</span>

                            @if ((child.label === 'Startup Verification Requests' || child.label === 'Verification Desk') && pendingVerificationsCount > 0) {
                              <span class="badge rounded-pill bg-danger text-white px-2 py-0 flex-shrink-0" style="font-size: 0.65rem;">
                                {{ pendingVerificationsCount }}
                              </span>
                            } @else if (child.badgeText) {
                              <span
                                class="badge rounded-pill px-2 py-0 flex-shrink-0"
                                [ngClass]="'badge-' + (child.badgeVariant || 'gold')"
                                style="font-size: 0.65rem;">
                                {{ child.badgeText }}
                              </span>
                            }
                          </a>
                        </li>
                      }
                    </ul>
                  }
                </div>
              } @else if (!item.isAction) {
                <!-- Route Navigation Item -->
                <a
                  [routerLink]="item.route"
                  routerLinkActive="active"
                  [routerLinkActiveOptions]="{ exact: isExactRoute(item.route) }"
                  class="nav-link-custom d-flex align-items-center rounded-3 text-decoration-none"
                  [class.gap-3]="!isCollapsed"
                  [class.px-3]="!isCollapsed"
                  [class.py-2]="true"
                  [class.justify-content-center]="isCollapsed"
                  [attr.title]="item.label"
                  (click)="onItemClick(item)">

                  <!-- Icon + Minimized Small Indicator -->
                  <div class="nav-icon-wrap position-relative flex-shrink-0 d-flex align-items-center justify-content-center">
                    <div class="nav-icon d-flex align-items-center justify-content-center" [innerHTML]="getIconSvg(item.icon)"></div>

                    @if (isCollapsed) {
                      @if (item.label === 'Startup Verification' && founderVerificationStatus) {
                        <span
                          class="mini-status-dot"
                          [ngClass]="getMiniVerificationDotClass(founderVerificationStatus)"
                          [title]="'Verification: ' + founderVerificationStatus">
                        </span>
                      } @else if ((item.label === 'Startup Verification Requests' || item.label === 'Verification Desk') && pendingVerificationsCount > 0) {
                        <span class="mini-count-badge" title="{{ pendingVerificationsCount }} Pending">
                          {{ pendingVerificationsCount > 9 ? '9+' : pendingVerificationsCount }}
                        </span>
                      } @else if (item.badgeText && item.badgeVariant === 'success') {
                        <span class="mini-status-dot bg-success" [title]="item.badgeText + ''"></span>
                      }
                    }
                  </div>

                  <!-- Label & Dynamic Badges (Expanded view) -->
                  @if (!isCollapsed) {
                    <span class="nav-label text-truncate flex-grow-1">{{ item.label }}</span>

                    @if (item.label === 'Startup Verification' && founderVerificationStatus) {
                      <span
                        class="badge rounded-pill px-2 py-0 border flex-shrink-0"
                        [ngClass]="getVerificationBadgeClass(founderVerificationStatus)"
                        style="font-size: 0.65rem;">
                        {{ founderVerificationStatus }}
                      </span>
                    } @else if ((item.label === 'Startup Verification Requests' || item.label === 'Verification Desk') && pendingVerificationsCount > 0) {
                      <span class="badge rounded-pill bg-danger text-white px-2 py-0 flex-shrink-0" style="font-size: 0.68rem;">
                        {{ pendingVerificationsCount }}
                      </span>
                    } @else if (item.badgeText) {
                      <span
                        class="badge rounded-pill px-2 py-0 flex-shrink-0"
                        [ngClass]="'badge-' + (item.badgeVariant || 'gold')"
                        style="font-size: 0.65rem;">
                        {{ item.badgeText }}
                      </span>
                    }
                  }
                </a>
              } @else {
                <!-- Action Item (e.g. Logout) -->
                <button
                  type="button"
                  class="btn w-100 nav-link-custom nav-link-action d-flex align-items-center rounded-3 text-start border-0 bg-transparent"
                  [class.gap-3]="!isCollapsed"
                  [class.px-3]="!isCollapsed"
                  [class.py-2]="true"
                  [class.justify-content-center]="isCollapsed"
                  [attr.title]="item.label"
                  (click)="handleAction(item.actionName)">

                  <div class="nav-icon-wrap flex-shrink-0 d-flex align-items-center justify-content-center">
                    <div class="nav-icon d-flex align-items-center justify-content-center text-danger" [innerHTML]="getIconSvg(item.icon)"></div>
                  </div>

                  @if (!isCollapsed) {
                    <span class="nav-label text-truncate text-danger fw-semibold">{{ item.label }}</span>
                  }
                </button>
              }

            </li>
          }
        </ul>
      </div>

      <!-- SIDEBAR FOOTER (Clickable User Profile Navigation across all 4 roles) -->
      <div class="sidebar-footer border-top p-2 bg-subtle">
        <a
          [routerLink]="getProfileRoute()"
          routerLinkActive="active-profile"
          (click)="onProfileFooterClick()"
          class="sidebar-profile-link d-flex align-items-center text-decoration-none rounded-3 transition-all"
          [class.gap-2]="!isCollapsed"
          [class.p-2]="!isCollapsed"
          [class.justify-content-center]="isCollapsed"
          [class.py-2]="isCollapsed"
          [attr.aria-label]="'Open ' + config.role + ' Profile Settings'"
          [attr.title]="(authService.currentUser()?.fullName || 'User') + ' (' + config.roleBadgeText + ') – Open Profile Settings'">
          <div class="user-avatar-circle flex-shrink-0 d-flex align-items-center justify-content-center fw-bold text-navy">
            {{ getUserInitials() }}
          </div>
          @if (!isCollapsed) {
            <div class="user-info overflow-hidden">
              <div class="fw-semibold text-navy text-truncate small lh-sm">{{ authService.currentUser()?.fullName || 'User' }}</div>
              <div class="text-muted text-truncate" style="font-size: 0.72rem;">{{ config.roleBadgeText }}</div>
            </div>
          }
        </a>
      </div>

    </aside>
  `,
  styles: [`
    .vb-sidebar {
      width: var(--vb-sidebar-width, 256px);
      height: 100vh;
      position: fixed;
      top: 0;
      left: 0;
      background-color: var(--vb-surface);
      border-right: 1px solid var(--vb-border);
      z-index: 1040;
      overflow-x: hidden;
      transition: width 0.22s cubic-bezier(0.16, 1, 0.3, 1), transform 0.22s ease;
    }

    .vb-sidebar.collapsed {
      width: var(--vb-sidebar-collapsed, 72px);
    }

    .sidebar-header {
      height: var(--vb-topbar-height, 60px);
      min-width: 0;
    }

    .compact-logo {
      width: 34px;
      height: 34px;
    }

    .sidebar-nav {
      overflow-x: hidden;
    }

    .nav-link-custom {
      color: var(--vb-ink-secondary);
      font-size: 0.85rem;
      font-weight: 500;
      border-radius: var(--vb-radius-sm) !important;
      transition: background-color 0.16s ease, color 0.16s ease;
      cursor: pointer;
      position: relative;
      white-space: nowrap;
      min-height: 38px;
    }

    .nav-link-custom:hover {
      background-color: var(--vb-surface-subtle);
      color: var(--vb-ink);
    }

    .nav-link-custom.active {
      background: var(--vb-accent-tint);
      color: var(--vb-ink) !important;
      font-weight: 600;
      border-left: 2.5px solid var(--vb-accent-bright);
    }

    .vb-sidebar.collapsed .nav-link-custom.active {
      background: var(--vb-accent-tint);
      color: var(--vb-accent) !important;
    }

    .nav-link-action:hover {
      background-color: rgba(220, 53, 69, 0.08) !important;
    }

    .nav-icon-wrap {
      width: 24px;
      height: 24px;
    }

    .nav-icon {
      width: 22px;
      height: 22px;
      color: inherit;
    }

    .mini-status-dot {
      position: absolute;
      top: -2px;
      right: -3px;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      border: 1.5px solid #ffffff;
    }

    .mini-count-badge {
      position: absolute;
      top: -5px;
      right: -6px;
      min-width: 15px;
      height: 15px;
      padding: 0 3px;
      border-radius: 999px;
      background-color: #dc3545;
      color: #ffffff;
      font-size: 0.6rem;
      font-weight: 700;
      line-height: 15px;
      text-align: center;
      border: 1.5px solid #ffffff;
    }

    .user-avatar-circle {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      background-color: var(--color-bg-secondary);
      border: 1.5px solid var(--border-light);
      font-size: 0.82rem;
    }

    .sidebar-profile-link {
      cursor: pointer;
      color: inherit;
    }

    .sidebar-profile-link:hover {
      background-color: rgba(197, 138, 40, 0.1);
    }

    .sidebar-profile-link:hover .user-avatar-circle,
    .sidebar-profile-link.active-profile .user-avatar-circle {
      border-color: var(--color-gold);
    }

    .sidebar-profile-link.active-profile {
      background-color: rgba(197, 138, 40, 0.12);
    }

    /* Expanded Badges */
    .badge-gold {
      background-color: rgba(197, 138, 40, 0.12);
      color: var(--color-gold-dark);
      border: 1px solid rgba(197, 138, 40, 0.25);
    }

    .badge-success {
      background-color: #D1FAE5;
      color: #065F46;
      border: 1px solid #A7F3D0;
    }

    .badge-danger {
      background-color: #FEE2E2;
      color: #991B1B;
      border: 1px solid #FECACA;
    }

    .badge-warning {
      background-color: #FEF3C7;
      color: #92400E;
      border: 1px solid #FDE68A;
    }

    /* Submenu & Group Accordion Styles */
    .nav-link-parent {
      cursor: pointer;
    }

    .nav-link-parent.active-parent {
      color: var(--color-navy);
      font-weight: 600;
    }

    .nav-chevron {
      transition: transform 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      opacity: 0.7;
    }

    .nav-chevron.rotated {
      transform: rotate(180deg);
      opacity: 1;
    }

    .submenu-list {
      border-left: 2px solid var(--border-light);
      margin-left: 1.5rem;
      animation: slideDown 0.2s ease-out;
    }

    @keyframes slideDown {
      from {
        opacity: 0;
        transform: translateY(-4px);
      }
      to {
        opacity: 1;
        transform: translateY(0);
      }
    }

    .nav-submenu-link {
      font-size: 0.82rem;
      min-height: 34px;
      padding-top: 0.35rem !important;
      padding-bottom: 0.35rem !important;
      color: var(--color-text-slate);
    }

    .nav-submenu-link:hover {
      background-color: var(--color-bg-secondary);
      color: var(--color-gold);
    }

    .nav-submenu-link.active {
      background: rgba(197, 138, 40, 0.12);
      color: var(--color-gold-dark) !important;
      font-weight: 600;
      border-left: 2px solid var(--color-gold);
    }

    .submenu-dot {
      width: 5px;
      height: 5px;
      border-radius: 50%;
      background-color: currentColor;
      opacity: 0.5;
    }

    .nav-submenu-link.active .submenu-dot {
      opacity: 1;
      background-color: var(--color-gold);
    }

    /* Mobile drawer styles */
    @media (max-width: 991.98px) {
      .vb-sidebar {
        transform: translateX(-100%);
        width: 316px !important;
      }
      .vb-sidebar.mobile-open {
        transform: translateX(0);
        box-shadow: 0 0 35px rgba(16, 29, 54, 0.25);
      }
    }
  `]
})
export class SidebarComponent implements OnInit, OnDestroy {
  @Input({ required: true }) config!: RoleNavConfig;
  @Input() founderVerificationStatus: string | null = null;
  @Input() pendingVerificationsCount: number = 0;
  @Input() hoverExpand: boolean = true;
  @Output() hoverChange = new EventEmitter<boolean>();

  sidebarService = inject(SidebarService);
  authService = inject(AuthService);
  private sanitizer = inject(DomSanitizer);
  private router = inject(Router);
  private routerSub: Subscription | null = null;

  isHovered = signal<boolean>(false);
  expandedGroups = signal<Record<string, boolean>>({});
  private leaveTimer: ReturnType<typeof setTimeout> | null = null;
  private lastTouchTime = 0;

  ngOnInit(): void {
    this.checkAndAutoExpand();
    this.routerSub = this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.checkAndAutoExpand();
    });
  }

  private checkAndAutoExpand(): void {
    if (!this.config?.items) return;
    for (const item of this.config.items) {
      if (item.children && this.isChildRouteActive(item)) {
        this.expandedGroups.update(g => ({ ...g, [item.label]: true }));
      }
    }
  }

  isGroupExpanded(label: string): boolean {
    return !!this.expandedGroups()[label];
  }

  toggleGroup(label: string): void {
    this.expandedGroups.update(g => ({
      ...g,
      [label]: !g[label]
    }));
  }

  isChildRouteActive(item: NavItem): boolean {
    if (!item.children || item.children.length === 0) return false;
    const currentUrl = this.router.url;
    return item.children.some(child => {
      if (!child.route) return false;
      return currentUrl === child.route || currentUrl.startsWith(child.route + '/') || currentUrl.startsWith(child.route + '?');
    });
  }

  hasPendingChildren(item: NavItem): boolean {
    if (!item.children) return false;
    return item.children.some(c => (c.label === 'Startup Verification Requests' || c.label === 'Verification Desk') && this.pendingVerificationsCount > 0);
  }

  get isCollapsed(): boolean {
    if (typeof window !== 'undefined' && window.innerWidth < 992) {
      return false; // Mobile/tablet drawer shows full labels when opened
    }
    if (this.hoverExpand) {
      return !this.isHovered();
    }
    return this.sidebarService.isCollapsed();
  }

  onTouchStart(): void {
    this.lastTouchTime = Date.now();
  }

  onMouseEnter(): void {
    if (!this.canUseDesktopHover()) return;
    if (this.leaveTimer) {
      clearTimeout(this.leaveTimer);
      this.leaveTimer = null;
    }
    if (!this.isHovered()) {
      this.isHovered.set(true);
      this.hoverChange.emit(true);
    }
  }

  onMouseLeave(): void {
    if (!this.canUseDesktopHover()) return;
    if (this.leaveTimer) {
      clearTimeout(this.leaveTimer);
    }
    this.leaveTimer = setTimeout(() => {
      this.isHovered.set(false);
      this.hoverChange.emit(false);
      this.leaveTimer = null;
    }, 150);
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    if (typeof window !== 'undefined' && window.innerWidth < 992 && this.isHovered()) {
      this.isHovered.set(false);
      this.hoverChange.emit(false);
    }
  }

  private canUseDesktopHover(): boolean {
    if (!this.hoverExpand || typeof window === 'undefined') return false;
    if (window.innerWidth < 992) return false;
    // Ignore simulated mouse events triggered right after touch interaction
    if (Date.now() - this.lastTouchTime < 600) return false;
    return true;
  }

  ngOnDestroy(): void {
    if (this.routerSub) {
      this.routerSub.unsubscribe();
      this.routerSub = null;
    }
    if (this.leaveTimer) {
      clearTimeout(this.leaveTimer);
      this.leaveTimer = null;
    }
  }

  getIconSvg(iconName?: string): SafeHtml {
    if (!iconName || !SIDEBAR_ICONS[iconName]) {
      return this.sanitizer.bypassSecurityTrustHtml(
        `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/></svg>`
      );
    }
    const paths = SIDEBAR_ICONS[iconName];
    return this.sanitizer.bypassSecurityTrustHtml(
      `<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${paths}</svg>`
    );
  }

  isExactRoute(route?: string): boolean {
    if (!route) return false;
    return route.endsWith('/dashboard');
  }

  getProfileRoute(): string {
    const role = (this.config?.role || 'FOUNDER').toLowerCase();
    return `/${role}/profile`;
  }

  onProfileFooterClick(): void {
    if (this.sidebarService.isMobileOpen()) {
      this.sidebarService.closeMobile();
    }
  }

  onItemClick(_item: NavItem): void {
    if (this.sidebarService.isMobileOpen()) {
      this.sidebarService.closeMobile();
    }
  }

  handleAction(actionName?: string): void {
    if (actionName === 'logout') {
      this.sidebarService.closeMobile();
      this.authService.logout();
    }
  }

  getUserInitials(): string {
    const name = this.authService.currentUser()?.fullName || 'User';
    const parts = name.trim().split(/\s+/);
    if (parts.length >= 2) {
      return (parts[0][0] + parts[1][0]).toUpperCase();
    }
    return name.slice(0, 2).toUpperCase();
  }

  getVerificationBadgeClass(status: string): string {
    switch (status.toUpperCase()) {
      case 'VERIFIED': return 'bg-success-subtle text-success border-success-subtle';
      case 'PENDING':
      case 'UNDER_REVIEW': return 'bg-warning-subtle text-warning-emphasis border-warning-subtle';
      case 'REJECTED':
      case 'RESUBMISSION_REQUIRED': return 'bg-danger-subtle text-danger border-danger-subtle';
      default: return 'bg-light text-muted border';
    }
  }

  getMiniVerificationDotClass(status: string): string {
    switch (status.toUpperCase()) {
      case 'VERIFIED': return 'bg-success';
      case 'PENDING':
      case 'UNDER_REVIEW': return 'bg-warning';
      case 'REJECTED':
      case 'RESUBMISSION_REQUIRED': return 'bg-danger';
      default: return 'bg-secondary';
    }
  }
}
