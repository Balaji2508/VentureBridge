import { Component, inject, signal, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, NavigationEnd } from '@angular/router';
import { Subscription } from 'rxjs';
import { filter } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { BrandLogoComponent } from '../brand-logo/brand-logo.component';
import { NotificationDropdownComponent } from '../notification-dropdown/notification-dropdown.component';
import { ThemeToggleComponent } from '../theme-toggle/theme-toggle.component';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule, BrandLogoComponent, NotificationDropdownComponent, ThemeToggleComponent],
  template: `
    <nav class="navbar navbar-expand-lg py-3 sticky-top vb-navbar">
      <div class="container-xl d-flex align-items-center justify-content-between">

        <!-- Brand Logo -->
        <app-brand-logo size="md" [showTagline]="false"></app-brand-logo>

        <!-- Mobile Toggler -->
        <button
          class="navbar-toggler border-0 shadow-none"
          type="button"
          (click)="toggleMobileMenu()"
          [attr.aria-expanded]="isMobileMenuOpen()"
          aria-label="Toggle navigation">
          <span class="navbar-toggler-icon"></span>
        </button>

        <!-- Nav Links -->
        <div class="collapse navbar-collapse justify-content-center" [class.show]="isMobileMenuOpen()" id="vbNavbarNav">
          <ul class="navbar-nav mx-auto align-items-center gap-1 gap-lg-3 my-2 my-lg-0">
            <li class="nav-item">
              <a class="nav-link px-3 fw-medium" routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact: true}" (click)="closeMobileMenu()">Home</a>
            </li>

            <!-- Explore Dropdown -->
            <li class="nav-item dropdown" [class.show]="isExploreDropdownOpen()">
              <a class="nav-link dropdown-toggle px-3 fw-medium" href="javascript:void(0)" role="button" (click)="toggleExplore($event)">
                Explore
              </a>
              <ul class="dropdown-menu shadow-sm rounded-3 border-0 py-2" [class.show]="isExploreDropdownOpen()">
                <li><a class="dropdown-item py-2 fw-medium" routerLink="/explore-startups" (click)="closeMobileMenu()">Discover Startups</a></li>
                <li><a class="dropdown-item py-2 fw-medium" routerLink="/explore-products" (click)="closeMobileMenu()">Explore Products</a></li>
              </ul>
            </li>

            <li class="nav-item">
              <a class="nav-link px-3 fw-medium" routerLink="/how-it-works" routerLinkActive="active" (click)="closeMobileMenu()">How It Works</a>
            </li>
            <li class="nav-item">
              <a class="nav-link px-3 fw-medium" routerLink="/pricing" routerLinkActive="active" (click)="closeMobileMenu()">Pricing</a>
            </li>
            <li class="nav-item">
              <a class="nav-link px-3 fw-medium" routerLink="/about" routerLinkActive="active" (click)="closeMobileMenu()">About</a>
            </li>
          </ul>
        </div>

        <!-- Auth Actions / User Menu -->
        <div class="d-flex align-items-center gap-2 gap-md-3">
          <!-- Theme Toggle -->
          <app-theme-toggle></app-theme-toggle>

          @if (authService.isAuthenticated()) {
            <!-- Notification Bell -->
            <app-notification-dropdown></app-notification-dropdown>

            <!-- Clean Role Badge (e.g. FOUNDER, INVESTOR, CUSTOMER, ADMIN) -->
            <span class="badge rounded-pill px-3 py-2 fw-bold text-uppercase d-none d-sm-inline-flex align-items-center"
                  [ngClass]="getRoleBadgeClass()"
                  style="font-size: 0.72rem; letter-spacing: 0.04em;">
              {{ cleanRole() }}
            </span>

            <!-- Dashboard Button (Routes to role-specific dashboard) -->
            <a [routerLink]="authService.getDashboardRoute()" (click)="closeMobileMenu()" class="btn btn-gold btn-sm rounded-pill px-3 py-2 fw-semibold d-inline-flex align-items-center gap-1 shadow-sm">
              <span>Dashboard</span>
              <span>→</span>
            </a>

            <!-- Logout -->
            <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-3 py-2 fw-semibold" (click)="logout()">
              Logout
            </button>
          } @else {
            <!-- Login Button -->
            <a routerLink="/login" (click)="closeMobileMenu()" class="btn btn-pill-subtle py-2 px-3 px-md-4 fw-semibold text-navy">
              Login
            </a>

            <!-- Sign Up Button -->
            <a routerLink="/register" (click)="closeMobileMenu()" class="btn btn-gold py-2 px-3 px-md-4 shadow-sm">
              Get Started
            </a>
          }
        </div>

      </div>
    </nav>
  `,
  styles: [`
    .vb-navbar {
      background-color: rgba(255, 255, 255, 0.95);
      backdrop-filter: blur(10px);
      border-bottom: 1px solid var(--border-light);
      transition: all 0.3s ease;
      z-index: 1030;
    }
    .nav-link {
      color: var(--color-text-navy);
      font-size: 0.95rem;
      border-radius: var(--radius-pill);
      transition: all 0.2s ease;
    }
    .nav-link:hover, .nav-link.active {
      color: var(--color-gold);
    }
    .dropdown-menu {
      border: 1px solid var(--border-light) !important;
      animation: fadeIn 0.15s ease-out;
    }
    .dropdown-item:hover {
      background-color: var(--color-bg-secondary);
      color: var(--color-gold);
    }
    .bg-gold {
      background-color: var(--color-gold) !important;
    }
    @media (max-width: 991.98px) {
      .navbar-collapse {
        background-color: var(--color-bg-white);
        border: 1px solid var(--border-light);
        border-radius: 14px;
        padding: 1rem;
        margin-top: 0.75rem;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.08);
      }
      :host-context([data-theme="dark"]) .navbar-collapse,
      :host-context(.dark-theme) .navbar-collapse {
        background-color: #171F30 !important;
        border-color: #344155 !important;
      }
    }
  `]
})
export class NavbarComponent implements OnInit, OnDestroy {
  authService = inject(AuthService);
  private router = inject(Router);
  private routerSub: Subscription | null = null;

  isMobileMenuOpen = signal<boolean>(false);
  isExploreDropdownOpen = signal<boolean>(false);

  ngOnInit(): void {
    this.routerSub = this.router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      this.closeMobileMenu();
    });
  }

  ngOnDestroy(): void {
    if (this.routerSub) {
      this.routerSub.unsubscribe();
    }
  }

  toggleMobileMenu(): void {
    this.isMobileMenuOpen.update(v => !v);
  }

  closeMobileMenu(): void {
    this.isMobileMenuOpen.set(false);
    this.isExploreDropdownOpen.set(false);
  }

  toggleExplore(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
    this.isExploreDropdownOpen.update(v => !v);
  }

  logout(): void {
    this.closeMobileMenu();
    this.authService.logout();
  }

  cleanRole(): string {
    const rawRole = this.authService.userRole() || '';
    return rawRole.replace(/^ROLE_/, '').toUpperCase();
  }

  getRoleBadgeClass(): string {
    const role = this.cleanRole();
    switch (role) {
      case 'FOUNDER': return 'badge-founder-tag';
      case 'INVESTOR': return 'badge-investor-tag';
      case 'CUSTOMER': return 'badge-customer-tag';
      case 'ADMIN': return 'badge-admin-tag';
      default: return 'badge-gold-subtle';
    }
  }
}
