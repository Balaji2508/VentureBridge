import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-brand-logo',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    @if (isLink) {
      <a [routerLink]="linkUrl" class="brand-logo text-decoration-none d-inline-flex align-items-center gap-2">
        <ng-container *ngTemplateOutlet="logoContent"></ng-container>
      </a>
    } @else {
      <div class="brand-logo brand-logo-container d-inline-flex align-items-center gap-2">
        <ng-container *ngTemplateOutlet="logoContent"></ng-container>
      </div>
    }

    <ng-template #logoContent>
      <!-- Luxury Geometric V Icon -->
      <div
        class="logo-mark flex-shrink-0"
        [style.width.px]="iconSize"
        [style.height.px]="iconSize"
        [style.minWidth.px]="iconSize"
        [style.minHeight.px]="iconSize">
        <svg
          [attr.width]="iconSize"
          [attr.height]="iconSize"
          viewBox="0 0 100 100"
          class="vb-logo-svg"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          aria-hidden="true">
          <defs>
            <linearGradient [attr.id]="goldGradId" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#E9B85F" />
              <stop offset="50%" stop-color="#C58A28" />
              <stop offset="100%" stop-color="#B77B19" />
            </linearGradient>
            <linearGradient [attr.id]="navyGradId" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#1E3259" />
              <stop offset="100%" stop-color="#101D36" />
            </linearGradient>
            <linearGradient [attr.id]="lightGradId" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stop-color="#F8FAFC" />
              <stop offset="100%" stop-color="#CBD5E1" />
            </linearGradient>
          </defs>
          <!-- Left Wing - Navy in Light Mode, Platinum/Ivory in Dark Mode -->
          <polygon
            class="vb-logo-left-wing"
            points="12,18 36,18 52,68 34,68"
            [attr.fill]="'url(#' + navyGradId + ')'"
            [style.--vb-navy-grad]="'url(#' + navyGradId + ')'"
            [style.--vb-light-grad]="'url(#' + lightGradId + ')'" />
          <!-- Right Wing - Gold Accent Ribbon -->
          <polygon points="44,18 68,18 88,82 64,82" [attr.fill]="'url(#' + goldGradId + ')'" />
          <polygon points="34,68 52,68 64,82 46,82" fill="#C58A28" />
        </svg>
      </div>

      <!-- Typography -->
      @if (showText) {
        <div class="d-flex flex-column text-nowrap">
          <span class="font-serif fw-bold text-navy lh-1" [ngStyle]="{'font-size.rem': size === 'lg' ? 1.7 : (size === 'sm' ? 1.2 : 1.35), 'letter-spacing': '-0.02em'}">
            Venture<span class="text-gold">Bridge</span>
          </span>
          @if (showTagline) {
            <span class="text-slate text-uppercase fw-semibold" style="font-size: 0.65rem; letter-spacing: 0.12em; margin-top: 2px;">
              India Ecosystem
            </span>
          }
        </div>
      }
    </ng-template>
  `,
  styles: [`
    :host {
      display: inline-flex;
      align-items: center;
    }
    .logo-mark {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      transition: transform 0.2s ease;
    }
    .vb-logo-svg {
      display: block;
      width: 100%;
      height: 100%;
    }
    .vb-logo-left-wing {
      fill: var(--vb-navy-grad);
    }
    :host-context([data-theme="dark"]) .vb-logo-left-wing,
    :host-context(.dark-theme) .vb-logo-left-wing,
    :host-context([data-bs-theme="dark"]) .vb-logo-left-wing {
      fill: var(--vb-light-grad);
    }
    a:hover .logo-mark {
      transform: scale(1.05);
    }
    .brand-logo-container {
      user-select: none;
      cursor: default;
    }
  `]
})
export class BrandLogoComponent {
  private static nextId = 0;
  private readonly uid = ++BrandLogoComponent.nextId;

  @Input() size: 'sm' | 'md' | 'lg' = 'md';
  @Input() showTagline: boolean = false;
  @Input() isLink: boolean = true;
  @Input() linkUrl: string = '/';
  @Input() showText: boolean = true;

  get iconSize(): number {
    return this.size === 'lg' ? 44 : (this.size === 'sm' ? 32 : 36);
  }

  get goldGradId(): string {
    return `vbGoldGrad-${this.uid}`;
  }

  get navyGradId(): string {
    return `vbNavyGrad-${this.uid}`;
  }

  get lightGradId(): string {
    return `vbLightGrad-${this.uid}`;
  }
}
