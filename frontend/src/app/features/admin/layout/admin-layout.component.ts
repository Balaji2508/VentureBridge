import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterModule } from '@angular/router';
import { SidebarComponent } from '../../../shared/components/sidebar/sidebar.component';
import { SidebarService } from '../../../shared/components/sidebar/sidebar.service';
import { ADMIN_NAV_CONFIG } from '../admin-nav.config';
import { AuthService } from '../../../core/services/auth.service';
import { StartupService } from '../../../core/services/startup.service';
import { NotificationDropdownComponent } from '../../../shared/components/notification-dropdown/notification-dropdown.component';
import { TopbarAccountMenuComponent } from '../../../shared/components/topbar-account-menu/topbar-account-menu.component';
import { ThemeToggleComponent } from '../../../shared/components/theme-toggle/theme-toggle.component';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterModule, SidebarComponent, NotificationDropdownComponent, TopbarAccountMenuComponent, ThemeToggleComponent],
  template: `
    <div class="dashboard-shell d-flex min-vh-100">

      <!-- Mobile Backdrop -->
      @if (sidebarService.isMobileOpen()) {
        <div class="sidebar-backdrop" (click)="sidebarService.closeMobile()"></div>
      }

      <!-- Dedicated Admin Sidebar with Hover Expand & Auto Minimize -->
      <app-sidebar
        [config]="navConfig"
        [pendingVerificationsCount]="pendingCount()"
        [hoverExpand]="true"
        (hoverChange)="onSidebarHover($event)">
      </app-sidebar>

      <!-- Main Shell with dynamic margin -->
      <div
        class="dashboard-main flex-grow-1 d-flex flex-column"
        [class.sidebar-collapsed]="!isSidebarHovered()">

        <!-- Top Header Bar -->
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
            <div class="portal-badge d-flex align-items-center gap-2 text-nowrap overflow-hidden">
              <span class="fw-bold text-navy fs-6 text-truncate">SuperAdmin Console</span>
              <span class="text-muted d-none d-xl-inline">•</span>
              <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-2 py-0 small d-none d-xl-inline">
                Compliance & Security
              </span>
            </div>
          </div>

          <!-- Right Actions -->
          <div class="d-flex align-items-center gap-2 gap-md-3 flex-shrink-0">
            <a routerLink="/admin/verifications" class="btn btn-gold btn-sm d-none d-xl-inline-flex px-3 rounded-pill text-nowrap">
              🛡️ Verification Desk ({{ pendingCount() }})
            </a>

            <!-- Notification Bell -->
            <app-notification-dropdown></app-notification-dropdown>

            <!-- Centralized Theme Toggle beside Profile Icon -->
            <app-theme-toggle></app-theme-toggle>

            <!-- Account & Profile Settings Menu -->
            <div class="border-start ps-2 ps-md-3">
              <app-topbar-account-menu role="ADMIN"></app-topbar-account-menu>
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
      margin-left: 280px;
      transition: margin-left 0.25s cubic-bezier(0.16, 1, 0.3, 1);
      min-width: 0;
    }

    .dashboard-main.sidebar-collapsed {
      margin-left: 78px;
    }

    .dashboard-topbar {
      height: 64px;
      z-index: 1030;
      border-color: var(--border-light) !important;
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
export class AdminLayoutComponent implements OnInit {
  navConfig = ADMIN_NAV_CONFIG;
  sidebarService = inject(SidebarService);
  authService = inject(AuthService);
  private startupService = inject(StartupService);

  pendingCount = signal<number>(0);
  isSidebarHovered = signal<boolean>(false);

  onSidebarHover(hovered: boolean): void {
    this.isSidebarHovered.set(hovered);
  }

  ngOnInit(): void {
    this.startupService.getAdminVerifications('PENDING').subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.pendingCount.set(res.data.length);
        }
      },
      error: () => this.pendingCount.set(0)
    });
  }
}
