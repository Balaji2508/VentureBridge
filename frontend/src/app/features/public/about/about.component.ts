import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="py-5 min-vh-100">
      <div class="container-xl">
        <div class="vb-page-header">
          <div>
            <div class="vb-eyebrow">Our Mission</div>
            <h1 class="vb-page-title">Where Indian Startups Meet Global Ambition</h1>
            <p class="vb-page-subtitle">Uniting capital discovery, enterprise product showcases, and Indian corporate compliance under one workspace.</p>
          </div>
          <a routerLink="/explore-startups" class="btn btn-outline-navy btn-sm">Explore Directory</a>
        </div>

        <div class="row g-4">
          <div class="col-lg-7">
            <div class="vb-surface p-4 p-lg-5 h-100">
              <h4 class="fw-bold text-navy mb-3">Eliminating Fragmentation Across India's Startup Stack</h4>
              <p class="text-slate mb-4" style="line-height: 1.7;">
                VentureBridge gives verified Indian founders a structured deal room and product showcase, gives institutional and angel investors audited due diligence workflows, and connects enterprise procurement teams directly to emerging B2B solutions.
              </p>
              <div class="row g-3">
                <div class="col-sm-6">
                  <div class="vb-subtle-card border rounded-3 p-3">
                    <div class="fw-bold text-navy">INR Native</div>
                    <div class="text-muted small">GST-ready Razorpay checkout &amp; invoicing</div>
                  </div>
                </div>
                <div class="col-sm-6">
                  <div class="vb-subtle-card border rounded-3 p-3">
                    <div class="fw-bold text-navy">Pan-India Coverage</div>
                    <div class="text-muted small">Built for founders across all 28 states &amp; UTs</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="col-lg-5">
            <div class="vb-surface p-4 p-lg-5 h-100 d-flex flex-column justify-content-center">
              <div class="vb-kpi-icon vb-kpi-icon-gold mb-3">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              </div>
              <h4 class="fw-bold text-navy mb-2">India-First Trust Architecture</h4>
              <p class="text-slate small mb-4" style="line-height: 1.65;">
                Engineered with MCA corporate registry verification, DPIIT Startup India support, private pitch deck vaults with revocation audit trails, and IST appointment workflows.
              </p>
              <div>
                <a routerLink="/register" class="btn btn-gold btn-sm">Get Started</a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AboutComponent {}
