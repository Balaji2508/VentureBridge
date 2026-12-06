import { Component, inject, signal, OnInit, OnDestroy, HostListener } from '@angular/core';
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
    <nav class="navbar navbar-expand-lg py-2 sticky-top vb-navbar">
      <div class="container-xl d-flex align-items-center justify-content-between" style="min-height: 52px;">

        <!-- Brand Logo -->
        <app-brand-logo size="md" [showTagline]="false"></app-brand-logo>

        <!-- Mobile Toggler -->
        <button
          class="navbar-toggler vb-mobile-toggler border shadow-none rounded-3 p-2"
          type="button"
          (click)="toggleMobileMenu()"
          [attr.aria-expanded]="isMobileMenuOpen()"
          aria-label="Toggle navigation">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
            <line x1="3" y1="6" x2="21" y2="6"></line>
            <line x1="3" y1="12" x2="21" y2="12"></line>
            <line x1="3" y1="18" x2="21" y2="18"></line>
          </svg>
        </button>

        <!-- Nav Links -->
        <div class="collapse navbar-collapse justify-content-center" [class.show]="isMobileMenuOpen()" id="vbNavbarNav">
          <ul class="navbar-nav mx-auto align-items-center gap-1 my-2 my-lg-0">
            <li class="nav-item">
              <a class="nav-link px-3 py-2 fw-medium" routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{exact: true}" (click)="closeMobileMenu()">Home</a>
            </li>

            <!-- Explore Dropdown -->
            <li class="nav-item dropdown" [class.show]="isExploreDropdownOpen()">
              <a class="nav-link dropdown-toggle px-3 py-2 fw-medium d-inline-flex align-items-center gap-1" href="javascript:void(0)" role="button" (click)="toggleExplore($event)">
                <span>Explore</span>
              </a>
              <ul class="dropdown-menu shadow-lg rounded-3 p-2 mt-2" [class.show]="isExploreDropdownOpen()" style="min-width: 240px;">
                <li>
                  <a class="dropdown-item py-2 px-3 rounded-2 d-flex flex-column" routerLink="/explore-startups" (click)="closeMobileMenu()">
                    <span class="fw-semibold small text-navy">Discover Startups</span>
                    <span class="text-muted" style="font-size: 0.72rem;">Verified Indian ventures raising capital</span>
                  </a>
                </li>
                <li>
                  <a class="dropdown-item py-2 px-3 rounded-2 d-flex flex-column" routerLink="/explore-products" (click)="closeMobileMenu()">
                    <span class="fw-semibold small text-navy">Explore Products</span>
                    <span class="text-muted" style="font-size: 0.72rem;">B2B software &amp; enterprise solutions</span>
                  </a>
                </li>
              </ul>
            </li>

            <li class="nav-item">
              <a class="nav-link px-3 py-2 fw-medium" routerLink="/how-it-works" routerLinkActive="active" (click)="closeMobileMenu()">How It Works</a>
            </li>
            <li class="nav-item">
              <a class="nav-link px-3 py-2 fw-medium" routerLink="/pricing" routerLinkActive="active" (click)="closeMobileMenu()">Pricing</a>
            </li>
            <li class="nav-item">
              <a class="nav-link px-3 py-2 fw-medium" routerLink="/about" routerLinkActive="active" (click)="closeMobileMenu()">About</a>
            </li>
          </ul>
        </div>

        <!-- Auth Actions / User Menu -->
        <div class="d-flex align-items-center gap-2">
          <app-theme-toggle></app-theme-toggle>

          @if (authService.isAuthenticated()) {
            <app-notification-dropdown></app-notification-dropdown>

            <span class="badge rounded-pill px-2 py-1 fw-semibold text-uppercase d-none d-sm-inline-flex align-items-center"
                  [ngClass]="getRoleBadgeClass()"
                  style="font-size: 0.68rem; letter-spacing: 0.05em;">
              {{ cleanRole() }}
            </span>

            <a [routerLink]="authService.getDashboardRoute()" (click)="closeMobileMenu()" class="btn btn-gold btn-sm px-3 fw-semibold d-inline-flex align-items-center gap-1">
              <span>Dashboard</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
            </a>

            <button type="button" class="btn btn-outline-danger btn-sm px-3 fw-medium" (click)="logout()">
              Logout
            </button>
          } @else {
            <a routerLink="/login" (click)="closeMobileMenu()" class="btn btn-pill-subtle btn-sm px-3">
              Sign In
            </a>
            <a routerLink="/register" (click)="closeMobileMenu()" class="btn btn-gold btn-sm px-3">
              Get Started
            </a>
          }
        </div>

      </div>
    </nav>
  `,
  styles: [`
    .vb-mobile-toggler {
      color: var(--vb-ink);
      border-color: var(--vb-border-strong) !important;
      align-items: center;
      justify-content: center;
    }
    @media (max-width: 991.98px) {
      .vb-mobile-toggler {
        display: inline-flex;
      }
    }
    .vb-navbar {
      background-color: rgba(250, 249, 247, 0.88);
      backdrop-filter: blur(12px);
      -webkit-backdrop-filter: blur(12px);
      border-bottom: 1px solid var(--vb-border);
      transition: background-color 0.2s ease, border-color 0.2s ease;
      z-index: 1030;
    }
    .nav-link {
      color: var(--vb-ink-secondary);
      font-size: 0.875rem;
      border-radius: var(--vb-radius-sm);
      transition: color var(--vb-transition), background-color var(--vb-transition);
    }
    .nav-link:hover {
      color: var(--vb-ink);
      background-color: var(--vb-surface-subtle);
    }
    .nav-link.active {
      color: var(--vb-ink);
      font-weight: 600;
      background-color: var(--vb-surface-subtle);
    }
    .dropdown-menu {
      border: 1px solid var(--vb-border) !important;
      background-color: var(--vb-surface);
      box-shadow: var(--vb-shadow-md) !important;
      animation: vbFadeIn 0.14s ease-out;
    }
    .dropdown-item:hover {
      background-color: var(--vb-surface-subtle);
    }
    @media (max-width: 991.98px) {
      .navbar-collapse {
        background-color: var(--vb-surface);
        border: 1px solid var(--vb-border);
        border-radius: var(--vb-radius-md);
        padding: 0.75rem;
        margin-top: 0.75rem;
        box-shadow: var(--vb-shadow-md);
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

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    this.isExploreDropdownOpen.set(false);
    this.isMobileMenuOpen.set(false);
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
