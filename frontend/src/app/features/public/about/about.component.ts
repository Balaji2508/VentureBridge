import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-about',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="py-5 bg-subtle min-vh-100" style="background-color: var(--color-bg-subtle);">
      <div class="container-xl">
        <div class="row align-items-center g-5 mb-5">
          <div class="col-lg-6">
            <span class="badge-gold-subtle mb-2">Our Mission</span>
            <h1 class="display-5 font-serif fw-bold text-navy mb-3">Where Indian Startups Meet Global Ambition</h1>
            <p class="text-slate fs-5 mb-4 lh-base">
              VentureBridge was built to solve the fragmentation in India's startup ecosystem. By uniting capital discovery, product showcases, and statutory compliance under one roof, we eliminate friction and empower founders to build generational companies.
            </p>
            <div class="d-flex flex-wrap gap-3">
              <div class="p-3 bg-white rounded-4 border shadow-sm flex-grow-1">
                <h4 class="fw-bold text-navy mb-0">₹1,200 Cr+</h4>
                <span class="text-slate small">Capital Target Pipeline</span>
              </div>
              <div class="p-3 bg-white rounded-4 border shadow-sm flex-grow-1">
                <h4 class="fw-bold text-navy mb-0">28 States</h4>
                <span class="text-slate small">Pan-India Coverage</span>
              </div>
            </div>
          </div>

          <div class="col-lg-6 text-center">
            <div class="p-5 bg-white rounded-5 shadow-sm border">
              <div class="display-3 text-gold mb-3">🇮🇳</div>
              <h4 class="font-serif fw-bold text-navy mb-2">India-First Architecture</h4>
              <p class="text-slate small mb-0">
                Engineered with native INR currency, MCA corporate registry integration, DPIIT Startup India compliance, and Razorpay payment rails.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class AboutComponent {}
