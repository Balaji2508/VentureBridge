import { Injectable, signal, inject } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class SidebarService {
  private router = inject(Router);

  // Desktop collapsed state, persisted in localStorage
  isCollapsed = signal<boolean>(
    typeof window !== 'undefined' && localStorage.getItem('vb_sidebar_collapsed') === 'true'
  );

  // Mobile drawer open state
  isMobileOpen = signal<boolean>(false);

  constructor() {
    // Automatically close mobile sidebar on navigation
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe(() => {
        this.closeMobile();
      });

    // Automatically close mobile drawer when window resized to desktop
    if (typeof window !== 'undefined') {
      window.addEventListener('resize', () => {
        if (window.innerWidth >= 992 && this.isMobileOpen()) {
          this.closeMobile();
        }
      });
    }
  }

  toggleCollapse(): void {
    const nextState = !this.isCollapsed();
    this.isCollapsed.set(nextState);
    if (typeof window !== 'undefined') {
      localStorage.setItem('vb_sidebar_collapsed', String(nextState));
    }
  }

  setCollapsed(collapsed: boolean): void {
    this.isCollapsed.set(collapsed);
    if (typeof window !== 'undefined') {
      localStorage.setItem('vb_sidebar_collapsed', String(collapsed));
    }
  }

  toggleMobile(): void {
    this.isMobileOpen.update(v => !v);
  }

  closeMobile(): void {
    this.isMobileOpen.set(false);
  }

  openMobile(): void {
    this.isMobileOpen.set(true);
  }
}
