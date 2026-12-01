import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-how-it-works',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="py-5 bg-subtle min-vh-100" style="background-color: var(--color-bg-subtle);">
      <div class="container-xl">
        <div class="text-center mb-5 pb-3">
          <span class="badge-gold-subtle mb-2">Process & Architecture</span>
          <h1 class="display-5 font-serif fw-bold text-navy mb-2">How VentureBridge Works</h1>
          <p class="text-slate fs-6" style="max-width: 600px; margin: 0 auto;">
            A unified, compliant ecosystem engineered for founders, investors, and enterprise customers.
          </p>
        </div>

        <div class="row g-4 mb-5">
          <!-- Step 1 -->
          <div class="col-md-4">
            <div class="card h-100 border-0 rounded-4 shadow-sm p-4 bg-white text-center">
              <div class="fs-1 mb-3 text-gold">1</div>
              <h4 class="fw-bold text-navy mb-2">Register & Verify</h4>
              <p class="text-slate small mb-0">
                Founders register and submit MCA CIN/LLPIN and DPIIT recognition for statutory screening and verified badge issuance.
              </p>
            </div>
          </div>

          <!-- Step 2 -->
          <div class="col-md-4">
            <div class="card h-100 border-0 rounded-4 shadow-sm p-4 bg-white text-center">
              <div class="fs-1 mb-3 text-gold">2</div>
              <h4 class="fw-bold text-navy mb-2">Showcase & Discover</h4>
              <p class="text-slate small mb-0">
                Startups showcase products, metrics, and investment rounds. Angel and institutional investors filter high-growth opportunities.
              </p>
            </div>
          </div>

          <!-- Step 3 -->
          <div class="col-md-4">
            <div class="card h-100 border-0 rounded-4 shadow-sm p-4 bg-white text-center">
              <div class="fs-1 mb-3 text-gold">3</div>
              <h4 class="fw-bold text-navy mb-2">Connect & Transact</h4>
              <p class="text-slate small mb-0">
                Schedule pitch sessions, execute enterprise RFPs, and scale with Razorpay GST-compliant subscription billing.
              </p>
            </div>
          </div>
        </div>

        <div class="text-center pt-4">
          <a routerLink="/register" class="btn btn-gold px-5 py-3 fs-6">
            Join the Ecosystem Today →
          </a>
        </div>
      </div>
    </div>
  `
})
export class HowItWorksComponent {}
