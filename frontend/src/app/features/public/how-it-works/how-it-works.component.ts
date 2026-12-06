import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-how-it-works',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="py-5 min-vh-100">
      <div class="container-xl">
        <div class="vb-page-header">
          <div>
            <div class="vb-eyebrow">Architecture</div>
            <h1 class="vb-page-title">How VentureBridge Works</h1>
            <p class="vb-page-subtitle">A structured workflow engineered for statutory trust, confidential deal diligence, and enterprise B2B procurement.</p>
          </div>
          <a routerLink="/register" class="btn btn-gold btn-sm">Join the Network</a>
        </div>

        <div class="row g-4 mb-5">
          <div class="col-md-4">
            <div class="vb-surface h-100 p-4">
              <div class="font-monospace text-gold fw-semibold small mb-2">01 / REGISTER &amp; VERIFY</div>
              <h5 class="fw-bold text-navy mb-2">Statutory Screening</h5>
              <p class="text-slate small mb-0">
                Founders register and submit MCA CIN/LLPIN, PAN, and DPIIT recognition for compliance verification before publishing fundraising terms.
              </p>
            </div>
          </div>

          <div class="col-md-4">
            <div class="vb-surface h-100 p-4">
              <div class="font-monospace text-gold fw-semibold small mb-2">02 / SHOWCASE &amp; DISCOVER</div>
              <h5 class="fw-bold text-navy mb-2">Curated Deal Flow</h5>
              <p class="text-slate small mb-0">
                Founders submit structured startup idea profiles and product listings while investors filter approved ventures by sector, stage, and location.
              </p>
            </div>
          </div>

          <div class="col-md-4">
            <div class="vb-surface h-100 p-4">
              <div class="font-monospace text-gold fw-semibold small mb-2">03 / CONNECT &amp; TRANSACT</div>
              <h5 class="fw-bold text-navy mb-2">Diligence &amp; Procurement</h5>
              <p class="text-slate small mb-0">
                Schedule diligence calls, manage enterprise RFP enquiries, and maintain INR GST-compliant Razorpay subscription billing.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  `
})
export class HowItWorksComponent {}
