import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ThemeService } from '../../../core/services/theme.service';

@Component({
  selector: 'app-theme-toggle',
  standalone: true,
  imports: [CommonModule],
  template: `
    <button
      type="button"
      class="btn-theme-toggle d-flex align-items-center justify-content-center"
      (click)="themeService.toggleTheme()"
      [attr.title]="themeService.isDarkMode() ? 'Switch to Light Mode' : 'Switch to Dark Mode'"
      [attr.aria-label]="themeService.isDarkMode() ? 'Switch to Light Mode' : 'Switch to Dark Mode'">
      @if (themeService.isDarkMode()) {
        <!-- Sun Icon for switching to light mode -->
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#E9B85F" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <circle cx="12" cy="12" r="5"></circle>
          <line x1="12" y1="1" x2="12" y2="3"></line>
          <line x1="12" y1="21" x2="12" y2="23"></line>
          <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
          <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
          <line x1="1" y1="12" x2="3" y2="12"></line>
          <line x1="21" y1="12" x2="23" y2="12"></line>
          <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
          <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
        </svg>
      } @else {
        <!-- Moon Icon for switching to dark mode -->
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#586579" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
        </svg>
      }
    </button>
  `,
  styles: [`
    .btn-theme-toggle {
      width: 36px;
      height: 36px;
      border-radius: 50%;
      border: 1px solid var(--border-light);
      background-color: var(--color-bg-white);
      color: var(--color-text-navy);
      transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1);
      cursor: pointer;
      padding: 0;
    }
    .btn-theme-toggle:hover {
      background-color: var(--color-bg-secondary);
      border-color: var(--color-gold);
      transform: scale(1.05);
    }
    .btn-theme-toggle:active {
      transform: scale(0.95);
    }
  `]
})
export class ThemeToggleComponent {
  readonly themeService = inject(ThemeService);
}
