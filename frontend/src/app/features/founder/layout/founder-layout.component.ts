import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterModule } from '@angular/router';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';
import { SidebarService } from '../../../shared/components/sidebar/sidebar.service';
import { FOUNDER_NAV_CONFIG } from '../founder-nav.config';
import { AuthService } from '../../../core/services/auth.service';
import { StartupService } from '../../../core/services/startup.service';
import { NotificationDropdownComponent } from '../../../shared/components/notification-dropdown/notification-dropdown.component';
import { TopbarAccountMenuComponent } from '../../../shared/components/topbar-account-menu/topbar-account-menu.component';
import { ThemeToggleComponent } from '../../../shared/components/theme-toggle/theme-toggle.component';

@Component({
  selector: 'app-founder-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterModule, SidebarComponent, NotificationDropdownComponent, TopbarAccountMenuComponent, ThemeToggleComponent],
  template: `
    <div class="dashboard-shell d-flex min-vh-100">

      <!-- Mobile Backdrop -->
      @if (sidebarService.isMobileOpen()) {
        <div class="sidebar-backdrop" (click)="sidebarService.closeMobile()"></div>
      }

      <!-- Dedicated Founder Sidebar with Hover Expand & Auto Minimize -->
      <app-sidebar
        [config]="navConfig"
        [founderVerificationStatus]="verificationStatus()"
        [hoverExpand]="true"
        (hoverChange)="onSidebarHover($event)">
      </app-sidebar>

      <!-- Main Shell with dynamic margin (Adjusts smoothly when hovered/minimized) -->
      <div
        class="dashboard-main flex-grow-1 d-flex flex-column"
        [class.sidebar-collapsed]="!isSidebarHovered()">

        <!-- Dashboard Top Header Bar -->
        <header class="dashboard-topbar d-flex align-items-center justify-content-between px-3 px-lg-4 border-bottom bg-white sticky-top">

          <div class="d-flex align-items-center gap-3">
            <!-- Mobile Menu Toggle (< 992px only) -->
            <button
              type="button"
              class="btn btn-sm btn-icon-subtle d-lg-none"
              (click)="sidebarService.toggleMobile()"
              aria-label="Open Navigation Menu">
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <line x1="3" y1="12" x2="21" y2="12"></line>
                <line x1="3" y1="6" x2="21" y2="6"></line>
                <line x1="3" y1="18" x2="21" y2="18"></line>
              </svg>
            </button>

            <!-- Portal Title -->
            <div class="portal-badge d-flex align-items-center gap-2">
              <span class="fw-semibold text-navy" style="font-size: 0.95rem;">Founder Workspace</span>
              <span class="text-muted d-none d-sm-inline">/</span>
              <span class="text-slate small d-none d-sm-inline">Venture &amp; Capital</span>
            </div>
          </div>

          <!-- Right Actions -->
          <div class="d-flex align-items-center gap-2">
            @if (verificationStatus()) {
              <a
                routerLink="/founder/verification"
                class="badge text-decoration-none rounded-pill px-3 py-1 d-none d-md-inline-flex align-items-center gap-1 border"
                [ngClass]="getVerificationBadgeClass(verificationStatus()!)"
                style="font-size: 0.72rem;">
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
                <span>{{ verificationStatus() === 'VERIFIED' ? 'MCA Verified' : 'Verification: ' + verificationStatus() }}</span>
              </a>
            }

            <!-- Notification Bell Dropdown -->
            <app-notification-dropdown></app-notification-dropdown>

            <!-- Centralized Theme Toggle beside Profile Icon -->
            <app-theme-toggle></app-theme-toggle>

            <!-- Account & Profile Settings Menu -->
            <div class="border-start ps-2 ps-md-3">
              <app-topbar-account-menu role="FOUNDER"></app-topbar-account-menu>
            </div>
          </div>

        </header>

        <!-- Router Outlet Content -->
        <main class="dashboard-content flex-grow-1 p-3 p-md-4 p-xl-4 bg-subtle" style="background-color: var(--color-bg-subtle);">
          <router-outlet></router-outlet>
        </main>

      </div>

    </div>
  `,
  styles: [`
    .dashboard-shell {
      position: relative;
      background-color: var(--color-bg-subtle);
    }

    .dashboard-main {
      margin-left: var(--vb-sidebar-width, 256px);
      transition: margin-left 0.22s cubic-bezier(0.16, 1, 0.3, 1);
      min-width: 0;
    }

    .dashboard-main.sidebar-collapsed {
      margin-left: var(--vb-sidebar-collapsed, 72px);
    }

    .dashboard-topbar {
      height: var(--vb-topbar-height, 60px);
      z-index: 1030;
      border-color: var(--vb-border) !important;
      backdrop-filter: blur(10px);
    }

    .btn-icon-subtle {
      border: 1px solid var(--border-light);
      background-color: #ffffff;
      color: var(--color-text-navy);
      width: 34px;
      height: 34px;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: all 0.2s ease;
    }

    .btn-icon-subtle:hover {
      background-color: var(--color-bg-secondary);
      border-color: var(--color-gold);
      color: var(--color-gold);
    }

    .sidebar-backdrop {
      position: fixed;
      inset: 0;
      background-color: rgba(16, 29, 54, 0.45);
      backdrop-filter: blur(2px);
      z-index: 1035;
    }

    @media (min-width: 992px) {
      .sidebar-backdrop {
        display: none !important;
      }
    }

    @media (max-width: 991.98px) {
      .dashboard-main {
        margin-left: 0 !important;
      }
    }
  `]
})
export class FounderLayoutComponent implements OnInit {
  navConfig = FOUNDER_NAV_CONFIG;
  sidebarService = inject(SidebarService);
  authService = inject(AuthService);
  private startupService = inject(StartupService);

  verificationStatus = signal<string | null>(null);
  isSidebarHovered = signal<boolean>(false);

  onSidebarHover(hovered: boolean): void {
    this.isSidebarHovered.set(hovered);
  }

  ngOnInit(): void {
    this.startupService.getMyStartups().subscribe({
      next: (res) => {
        if (res.success && res.data && res.data.length > 0) {
          this.verificationStatus.set(res.data[0].verificationStatus || 'NOT_SUBMITTED');
        } else {
          this.verificationStatus.set('NOT_SUBMITTED');
        }
      },
      error: () => this.verificationStatus.set('NOT_SUBMITTED')
    });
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
}
