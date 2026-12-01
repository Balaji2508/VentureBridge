import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { StartupService } from '../../../core/services/startup.service';
import { Startup } from '../../../core/models/startup.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterModule, InrCurrencyPipe],
  template: `
    <div class="landing-page overflow-hidden">

      <!-- HERO SECTION -->
      <section class="hero-section position-relative py-5">
        <div class="container-xl py-lg-4">
          <div class="row align-items-center g-5">

            <!-- Left Hero Content -->
            <div class="col-lg-6">

              <!-- Tag Pill -->
              <div class="badge-pill-network mb-4">
                <span class="fs-6">🚀</span>
                <span>Startup • Investor • Customer Network</span>
              </div>

              <!-- Main Heading -->
              <h1 class="display-4 font-serif fw-bold text-navy mb-3 lh-sm">
                Where Startups <br />
                Meet Capital, <br />
                <span class="text-gold-gradient">Customers and Growth</span>
              </h1>

              <!-- Subheading -->
              <p class="text-slate fs-5 mb-4 lh-base" style="max-width: 520px;">
                A premium platform for Indian founders to showcase startups, connect with institutional & angel investors, and reach verified enterprise customers — all in one unified ecosystem.
              </p>

              <!-- CTA Buttons -->
              <div class="d-flex flex-wrap align-items-center gap-3 mb-5">
                @if (authService.isAuthenticated()) {
                  <a [routerLink]="authService.getDashboardRoute()" class="btn btn-gold px-4 py-3 fs-6">
                    Go to Your Dashboard <span class="ms-1">→</span>
                  </a>
                  <a routerLink="/explore-startups" class="btn btn-outline-navy px-4 py-3 fs-6">
                    Explore Startups
                  </a>
                } @else {
                  <a routerLink="/register" class="btn btn-gold px-4 py-3 fs-6">
                    Join VentureBridge <span class="ms-1">→</span>
                  </a>
                  <a routerLink="/explore-startups" class="btn btn-outline-navy px-4 py-3 fs-6">
                    Explore Startups
                  </a>
                }
              </div>

              <!-- Metrics Row -->
              <div class="row g-4 pt-3 border-top" style="border-color: var(--border-light) !important;">
                <div class="col-4">
                  <div class="d-flex align-items-center gap-2">
                    <div class="metric-icon text-gold">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <polygon points="12 2 2 7 12 12 22 7 12 2"></polygon>
                        <polyline points="2 17 12 22 22 17"></polyline>
                        <polyline points="2 12 12 17 22 12"></polyline>
                      </svg>
                    </div>
                    <div>
                      <h4 class="fw-bold text-navy mb-0">1,200+</h4>
                      <span class="text-slate small">Startups</span>
                    </div>
                  </div>
                </div>

                <div class="col-4">
                  <div class="d-flex align-items-center gap-2">
                    <div class="metric-icon text-gold">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                        <circle cx="9" cy="7" r="4"></circle>
                        <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                        <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                      </svg>
                    </div>
                    <div>
                      <h4 class="fw-bold text-navy mb-0">500+</h4>
                      <span class="text-slate small">Investors</span>
                    </div>
                  </div>
                </div>

                <div class="col-4">
                  <div class="d-flex align-items-center gap-2">
                    <div class="metric-icon text-gold">
                      <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                        <rect x="2" y="7" width="20" height="14" rx="2" ry="2"></rect>
                        <path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"></path>
                      </svg>
                    </div>
                    <div>
                      <h4 class="fw-bold text-navy mb-0">3,000+</h4>
                      <span class="text-slate small">Customers</span>
                    </div>
                  </div>
                </div>
              </div>

            </div>

            <!-- Right Hero Visual -->
            <div class="col-lg-6 position-relative">
              <div class="hero-image-wrapper position-relative">

                <!-- Background Gold Arc -->
                <div class="hero-gold-arc"></div>

                <!-- Main Image -->
                <div class="hero-img-container shadow-floating rounded-5 overflow-hidden position-relative">
                  <img
                    src="/images/hero-meeting.jpg"
                    alt="Indian Startup Founders and Investors Meeting in Modern Boardroom"
                    class="img-fluid w-100 object-fit-cover"
                    style="min-height: 440px; max-height: 520px;"
                    onerror="this.src='/sample_reference.jpg'"
                  />
                </div>

                <!-- Floating Card 1: Investor Meeting Confirmed -->
                <div class="floating-card meeting-card shadow-lg p-3 rounded-4 bg-white position-absolute d-flex align-items-center gap-3">
                  <div class="badge-gold-subtle p-2 rounded-circle">
                    <span class="fs-5">🚀</span>
                  </div>
                  <div>
                    <div class="fw-bold text-navy small">Investor Meeting</div>
                    <div class="text-slate" style="font-size: 0.75rem;">Series A Pitch • Today, 3:30 PM IST</div>
                    <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-0 mt-1" style="font-size: 0.7rem;">
                      ✓ Confirmed
                    </span>
                  </div>
                </div>

                <!-- Floating Card 2: Growth Metric -->
                <div class="floating-card growth-card shadow-lg p-3 rounded-4 bg-white position-absolute d-flex align-items-center gap-3">
                  <div class="p-2 rounded-3" style="background-color: rgba(197, 138, 40, 0.15);">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#C58A28" stroke-width="2.5">
                      <line x1="18" y1="20" x2="18" y2="10"></line>
                      <line x1="12" y1="20" x2="12" y2="4"></line>
                      <line x1="6" y1="20" x2="6" y2="14"></line>
                    </svg>
                  </div>
                  <div>
                    <div class="fw-bold text-navy fs-5 mb-0">+42%</div>
                    <div class="text-slate" style="font-size: 0.72rem;">Opportunity Growth</div>
                  </div>
                </div>

              </div>
            </div>

          </div>
        </div>
      </section>

      <!-- UNIFIED PLATFORM FOR THE STARTUP ECOSYSTEM (4 ROLE CARDS) -->
      <section class="py-5 bg-white">
        <div class="container-xl py-4">

          <div class="text-center mb-5">
            <h2 class="display-6 font-serif fw-bold text-navy">
              A Unified Platform for the <span class="text-gold">Startup Ecosystem</span>
            </h2>
            <div class="heading-accent-line"></div>
          </div>

          <div class="row g-4">

            <!-- 1. For Founders -->
            <div class="col-lg-3 col-md-6">
              <div class="role-card h-100 p-4 rounded-4 border card-hover d-flex flex-column justify-content-between" style="background: linear-gradient(180deg, #F9F8FF 0%, #FFFFFF 100%);">
                <div>
                  <div class="role-icon-box mb-3 text-purple" style="color: #6C5CE7;">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09z"></path>
                      <path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2z"></path>
                    </svg>
                  </div>
                  <h4 class="fw-bold text-navy mb-2">For Founders</h4>
                  <p class="text-slate small mb-4">
                    Showcase your startup, manage products, connect with verified investors and find paying enterprise customers.
                  </p>
                </div>
                <a routerLink="/register" class="btn btn-link text-decoration-none p-0 fw-semibold" style="color: #6C5CE7;">
                  Get Started →
                </a>
              </div>
            </div>

            <!-- 2. For Investors -->
            <div class="col-lg-3 col-md-6">
              <div class="role-card h-100 p-4 rounded-4 border card-hover d-flex flex-column justify-content-between" style="background: linear-gradient(180deg, #F0FAF5 0%, #FFFFFF 100%);">
                <div>
                  <div class="role-icon-box mb-3 text-success">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <line x1="12" y1="1" x2="12" y2="23"></line>
                      <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"></path>
                    </svg>
                  </div>
                  <h4 class="fw-bold text-navy mb-2">For Investors</h4>
                  <p class="text-slate small mb-4">
                    Discover high-potential startups, review statutory filings and pitch decks, and schedule direct 1-on-1 meetings.
                  </p>
                </div>
                <a routerLink="/register" class="btn btn-link text-decoration-none p-0 fw-semibold text-success">
                  Join as Investor →
                </a>
              </div>
            </div>

            <!-- 3. For Customers -->
            <div class="col-lg-3 col-md-6">
              <div class="role-card h-100 p-4 rounded-4 border card-hover d-flex flex-column justify-content-between" style="background: linear-gradient(180deg, #FFF9F2 0%, #FFFFFF 100%);">
                <div>
                  <div class="role-icon-box mb-3 text-warning" style="color: #E67E22;">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                      <circle cx="9" cy="7" r="4"></circle>
                      <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                      <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
                    </svg>
                  </div>
                  <h4 class="fw-bold text-navy mb-2">For Customers</h4>
                  <p class="text-slate small mb-4">
                    Explore innovative products, connect with founders, submit enterprise RFPs and request personalized demonstrations.
                  </p>
                </div>
                <a routerLink="/register" class="btn btn-link text-decoration-none p-0 fw-semibold" style="color: #E67E22;">
                  Join as Customer →
                </a>
              </div>
            </div>

            <!-- 4. For Admins -->
            <div class="col-lg-3 col-md-6">
              <div class="role-card h-100 p-4 rounded-4 border card-hover d-flex flex-column justify-content-between" style="background: linear-gradient(180deg, #F0F6FF 0%, #FFFFFF 100%);">
                <div>
                  <div class="role-icon-box mb-3 text-primary">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                      <path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path>
                    </svg>
                  </div>
                  <h4 class="fw-bold text-navy mb-2">For Admins</h4>
                  <p class="text-slate small mb-4">
                    Manage users, verify MCA/DPIIT filings, moderate content and maintain regulatory compliance and platform security.
                  </p>
                </div>
                <a routerLink="/login" class="btn btn-link text-decoration-none p-0 fw-semibold text-primary">
                  Admin Access →
                </a>
              </div>
            </div>

          </div>
        </div>
      </section>

      <!-- FEATURED VERIFIED STARTUPS SECTION -->
      <section class="py-5" style="background-color: var(--color-bg-secondary);">
        <div class="container-xl py-4">
          <div class="d-flex flex-column flex-md-row align-items-md-center justify-content-between mb-4">
            <div>
              <span class="badge-gold-subtle mb-2">Curated & Verified</span>
              <h2 class="display-6 font-serif fw-bold text-navy mb-0">Featured Indian Startups</h2>
            </div>
            <a routerLink="/explore-startups" class="btn btn-outline-navy btn-sm mt-3 mt-md-0">
              View All Startups ({{ featuredStartups().length }}) →
            </a>
          </div>

          <div class="row g-4">
            @for (startup of featuredStartups(); track startup.id) {
              <div class="col-lg-4 col-md-6">
                <div class="card h-100 border-0 rounded-4 shadow-sm p-4 card-hover bg-white position-relative">

                  <div class="d-flex align-items-center justify-content-between mb-3">
                    <span class="badge bg-light text-navy border px-2 py-1 rounded-pill small">{{ startup.industry }}</span>
                    @if (startup.verificationStatus === 'VERIFIED') {
                      <span class="badge bg-success-subtle text-success border border-success-subtle px-2 py-1 rounded-pill small">
                        ✓ MCA Verified
                      </span>
                    }
                  </div>

                  <h4 class="fw-bold text-navy mb-1">{{ startup.name }}</h4>
                  <p class="text-slate small mb-3 text-truncate-2" style="min-height: 42px;">{{ startup.shortDescription }}</p>

                  <div class="bg-light p-3 rounded-3 mb-3">
                    <div class="d-flex justify-content-between small text-slate mb-1">
                      <span>Funding Target:</span>
                      <strong class="text-navy">{{ startup.fundingAmountRequired | inrCurrency:true }}</strong>
                    </div>
                    <div class="d-flex justify-content-between small text-slate">
                      <span>Stage:</span>
                      <span class="badge bg-white text-navy border">{{ startup.fundingStage || 'Seed' }}</span>
                    </div>
                  </div>

                  <div class="d-flex align-items-center justify-content-between pt-2 border-top mt-auto">
                    <span class="text-muted small">📍 {{ startup.city || startup.headquarters || 'India' }}</span>
                    <a [routerLink]="['/explore-startups']" class="btn btn-sm btn-link text-gold fw-semibold text-decoration-none p-0">
                      View Profile →
                    </a>
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      </section>

      <!-- STATUTORY TRUST HIGHLIGHT -->
      <section class="py-5 bg-white border-top">
        <div class="container-xl py-4">
          <div class="row align-items-center g-5">
            <div class="col-lg-6">
              <span class="badge-gold-subtle mb-2">Regulatory Trust</span>
              <h2 class="display-6 font-serif fw-bold text-navy mb-3">
                India's First Platform with Built-in Statutory Compliance
              </h2>
              <p class="text-slate mb-4">
                We believe trust is the cornerstone of startup capital. VentureBridge verifies legal entity types, MCA Corporate Identity Numbers (CIN/LLPIN), and DPIIT Startup India recognitions before any founder can publish fundraising details.
              </p>

              <div class="d-flex flex-column gap-3">
                <div class="d-flex align-items-start gap-3">
                  <div class="badge-gold-subtle p-2 rounded-circle">✓</div>
                  <div>
                    <h6 class="fw-bold text-navy mb-1">MCA Master Data Validation</h6>
                    <p class="text-slate small mb-0">Cross-verified against Ministry of Corporate Affairs registrar data.</p>
                  </div>
                </div>

                <div class="d-flex align-items-start gap-3">
                  <div class="badge-gold-subtle p-2 rounded-circle">✓</div>
                  <div>
                    <h6 class="fw-bold text-navy mb-1">DPIIT Startup India Integration</h6>
                    <p class="text-slate small mb-0">Priority discovery for recognized startups eligible for Section 56(2)(viib) benefits.</p>
                  </div>
                </div>

                <div class="d-flex align-items-start gap-3">
                  <div class="badge-gold-subtle p-2 rounded-circle">✓</div>
                  <div>
                    <h6 class="fw-bold text-navy mb-1">Razorpay Invoicing & 18% GST Compliance</h6>
                    <p class="text-slate small mb-0">Instant tax invoices with statutory GSTIN breakdown for all platform transactions.</p>
                  </div>
                </div>
              </div>
            </div>

            <div class="col-lg-6 text-center">
              <div class="p-5 rounded-5 bg-subtle border" style="background-color: var(--color-bg-secondary);">
                <div class="display-3 text-gold mb-3">🛡️</div>
                <h4 class="font-serif fw-bold text-navy mb-2">100% Verified Network</h4>
                <p class="text-slate small mb-4" style="max-width: 400px; margin: 0 auto;">
                  Protecting founders and investors with identity screening, corporate verification, and secure Indian banking integration.
                </p>
                <a routerLink="/register" class="btn btn-gold px-4 py-2">
                  Create Your Verified Profile →
                </a>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  `,
  styles: [`
    .hero-section {
      background: radial-gradient(circle at 10% 20%, rgba(248, 246, 241, 0.8) 0%, rgba(255, 255, 255, 1) 90%);
    }
    .hero-gold-arc {
      position: absolute;
      top: -30px;
      right: -20px;
      width: 110%;
      height: 110%;
      border-radius: 50% 0 0 50%;
      border: 2px solid rgba(197, 138, 40, 0.25);
      z-index: 1;
      pointer-events: none;
    }
    .hero-img-container {
      z-index: 2;
    }
    .meeting-card {
      top: 25px;
      right: -20px;
      z-index: 3;
      border: 1px solid var(--border-light);
      min-width: 250px;
    }
    .growth-card {
      bottom: 30px;
      left: -25px;
      z-index: 3;
      border: 1px solid var(--border-light);
      min-width: 210px;
    }
    .role-card {
      border-color: var(--border-light) !important;
      transition: all 0.3s ease;
    }
    .text-truncate-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  `]
})
export class LandingComponent implements OnInit {
  authService = inject(AuthService);
  private startupService = inject(StartupService);
  featuredStartups = signal<Startup[]>([]);

  ngOnInit(): void {
    this.startupService.getFeaturedStartups().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.featuredStartups.set(res.data);
        }
      },
      error: (err) => console.error('Failed to load featured startups', err)
    });
  }
}
