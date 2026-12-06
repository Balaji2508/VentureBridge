import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { BrandLogoComponent } from '../brand-logo/brand-logo.component';

@Component({
  selector: 'app-footer',
  standalone: true,
  imports: [CommonModule, RouterModule, BrandLogoComponent],
  template: `
    <footer class="vb-footer pt-5 pb-4 mt-auto">
      <div class="container-xl">
        <div class="row g-4 pb-5">

          <!-- Column 1: Brand Info -->
          <div class="col-lg-4 col-md-6">
            <app-brand-logo size="md" [showTagline]="true"></app-brand-logo>
            <p class="text-slate mt-3 pe-lg-4 small" style="line-height: 1.65;">
              India's startup capital and enterprise procurement marketplace. Connecting verified founders with institutional venture funds, angels, and B2B buyers.
            </p>
            <div class="d-flex flex-wrap align-items-center gap-2 mt-3">
              <span class="badge-pill-network py-1 px-2" style="font-size: 0.72rem;">INR Native</span>
              <span class="badge-pill-network py-1 px-2" style="font-size: 0.72rem;">MCA Verified</span>
              <span class="badge-pill-network py-1 px-2" style="font-size: 0.72rem;">DPIIT Aligned</span>
            </div>
          </div>

          <!-- Column 2: Platform Links -->
          <div class="col-lg-2 col-md-3 col-6">
            <h6 class="text-muted fw-semibold text-uppercase mb-3" style="font-size: 0.72rem; letter-spacing: 0.08em;">Platform</h6>
            <ul class="list-unstyled d-flex flex-column gap-2 mb-0 small">
              <li><a routerLink="/explore-startups" class="footer-link">Discover Startups</a></li>
              <li><a routerLink="/explore-products" class="footer-link">Product Marketplace</a></li>
              <li><a routerLink="/pricing" class="footer-link">Founder Pricing</a></li>
              <li><a routerLink="/how-it-works" class="footer-link">How It Works</a></li>
            </ul>
          </div>

          <!-- Column 3: Ecosystem Roles -->
          <div class="col-lg-2 col-md-3 col-6">
            <h6 class="text-muted fw-semibold text-uppercase mb-3" style="font-size: 0.72rem; letter-spacing: 0.08em;">Portals</h6>
            <ul class="list-unstyled d-flex flex-column gap-2 mb-0 small">
              <li><a routerLink="/register" class="footer-link">For Founders</a></li>
              <li><a routerLink="/register" class="footer-link">For Investors</a></li>
              <li><a routerLink="/register" class="footer-link">For Enterprise Buyers</a></li>
              <li><a routerLink="/login" class="footer-link">Portal Sign In</a></li>
            </ul>
          </div>

          <!-- Column 4: Compliance & Statutory Portals -->
          <div class="col-lg-4 col-md-12">
            <h6 class="text-muted fw-semibold text-uppercase mb-3" style="font-size: 0.72rem; letter-spacing: 0.08em;">Statutory Trust &amp; Compliance</h6>
            <p class="text-slate small mb-3" style="line-height: 1.6;">
              Built for Indian corporate governance. Founders link MCA CIN/LLPIN records and DPIIT startup recognition before fundraising goes live.
            </p>
            <div class="d-flex flex-wrap gap-2">
              <a href="https://www.mca.gov.in/content/mca/global/en/home.html" target="_blank" rel="noopener" class="btn btn-sm btn-pill-subtle">
                <span>MCA Master Data</span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>
              </a>
              <a href="https://www.startupindia.gov.in/" target="_blank" rel="noopener" class="btn btn-sm btn-pill-subtle">
                <span>Startup India DPIIT</span>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>
              </a>
            </div>
          </div>

        </div>

        <div class="border-top pt-3 d-flex flex-column flex-md-row align-items-center justify-content-between gap-2 text-muted" style="font-size: 0.78rem;">
          <p class="mb-0">&copy; 2026 VentureBridge Technologies India Pvt Ltd.</p>
          <p class="mb-0">Currency: <strong>INR (&#8377;)</strong> &middot; Region: <strong>Asia/Kolkata (IST)</strong></p>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    .vb-footer {
      background-color: var(--vb-surface-subtle);
      border-top: 1px solid var(--vb-border);
    }
    .footer-link {
      color: var(--vb-ink-secondary);
      text-decoration: none;
      transition: color var(--vb-transition);
    }
    .footer-link:hover {
      color: var(--vb-accent);
    }
  `]
})
export class FooterComponent {}
