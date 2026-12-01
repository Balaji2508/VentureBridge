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
        <div class="row g-4 mb-5">

          <!-- Column 1: Brand Info -->
          <div class="col-lg-4 col-md-6">
            <app-brand-logo size="lg" [showTagline]="true"></app-brand-logo>
            <p class="text-slate mt-3 pe-lg-4 font-sans" style="font-size: 0.95rem; line-height: 1.7;">
              India's premier startup networking and capital marketplace. Connecting high-growth founders with institutional venture capital, angel networks, and enterprise buyers.
            </p>
            <div class="d-flex align-items-center gap-2 mt-3 text-slate small">
              <span class="badge bg-white text-navy border px-2 py-1 rounded-pill">₹ INR Native</span>
              <span class="badge bg-white text-navy border px-2 py-1 rounded-pill">MCA Verified</span>
              <span class="badge bg-white text-navy border px-2 py-1 rounded-pill">DPIIT Aligned</span>
            </div>
          </div>

          <!-- Column 2: Platform Links -->
          <div class="col-lg-2 col-md-3 col-6">
            <h6 class="text-navy fw-bold text-uppercase mb-3" style="font-size: 0.82rem; letter-spacing: 0.08em;">Platform</h6>
            <ul class="list-unstyled d-flex flex-column gap-2 mb-0" style="font-size: 0.9rem;">
              <li><a routerLink="/explore-startups" class="footer-link">Discover Startups</a></li>
              <li><a routerLink="/explore-products" class="footer-link">Product Showcase</a></li>
              <li><a routerLink="/pricing" class="footer-link">Founder Pricing</a></li>
              <li><a routerLink="/how-it-works" class="footer-link">How It Works</a></li>
            </ul>
          </div>

          <!-- Column 3: Ecosystem Roles -->
          <div class="col-lg-2 col-md-3 col-6">
            <h6 class="text-navy fw-bold text-uppercase mb-3" style="font-size: 0.82rem; letter-spacing: 0.08em;">Ecosystem</h6>
            <ul class="list-unstyled d-flex flex-column gap-2 mb-0" style="font-size: 0.9rem;">
              <li><a routerLink="/register" class="footer-link">For Founders</a></li>
              <li><a routerLink="/register" class="footer-link">For Angel & VC</a></li>
              <li><a routerLink="/register" class="footer-link">For Enterprise Buyers</a></li>
              <li><a routerLink="/login" class="footer-link">Portal Sign In</a></li>
            </ul>
          </div>

          <!-- Column 4: Compliance & Statutory Portals -->
          <div class="col-lg-4 col-md-12">
            <h6 class="text-navy fw-bold text-uppercase mb-3" style="font-size: 0.82rem; letter-spacing: 0.08em;">Statutory Portals & Trust</h6>
            <p class="text-slate small mb-3">
              VentureBridge complies with Indian statutory regulations. Founders can link MCA CIN/LLPIN and DPIIT recognition for verified badge status.
            </p>
            <div class="d-flex flex-wrap gap-2">
              <a href="https://www.mca.gov.in/content/mca/global/en/home.html" target="_blank" rel="noopener" class="btn btn-sm btn-outline-secondary rounded-pill bg-white px-3 py-1 text-navy border">
                MCA Master Data ↗
              </a>
              <a href="https://www.startupindia.gov.in/" target="_blank" rel="noopener" class="btn btn-sm btn-outline-secondary rounded-pill bg-white px-3 py-1 text-navy border">
                Startup India DPIIT ↗
              </a>
            </div>
          </div>

        </div>

        <div class="border-top pt-4 d-flex flex-column flex-md-row align-items-center justify-content-between gap-3 text-slate small">
          <p class="mb-0">© 2026 VentureBridge Technologies India Pvt Ltd. All rights reserved.</p>
          <p class="mb-0">Default currency: <strong>Indian Rupee (₹ INR)</strong> • Time Zone: <strong>Asia/Kolkata (IST)</strong></p>
        </div>
      </div>
    </footer>
  `,
  styles: [`
    .vb-footer {
      background-color: var(--color-bg-subtle);
      border-top: 1px solid var(--border-light);
    }
    .footer-link {
      color: var(--color-text-slate);
      text-decoration: none;
      transition: color 0.2s ease;
    }
    .footer-link:hover {
      color: var(--color-gold);
      transform: translateX(2px);
    }
  `]
})
export class FooterComponent {}
