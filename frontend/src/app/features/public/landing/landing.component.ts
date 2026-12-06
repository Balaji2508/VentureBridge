import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../core/services/auth.service';
import { StartupService } from '../../../core/services/startup.service';
import { Startup } from '../../../core/models/startup.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

type EcosystemRoleTab = 'FOUNDER' | 'INVESTOR' | 'CUSTOMER' | 'GOVERNANCE';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, RouterModule, InrCurrencyPipe],
  template: `
    <div class="landing-page overflow-hidden">

      <!-- EXECUTIVE HERO -->
      <section class="vb-hero position-relative py-5 py-lg-6">
        <div class="container-xl py-lg-4">
          <div class="row align-items-center g-5">

            <div class="col-lg-6">
              <div class="badge-pill-network mb-4">
                <span class="vb-live-dot"></span>
                <span>India Venture &amp; Enterprise Network</span>
              </div>

              <h1 class="vb-hero-headline font-serif text-navy mb-3">
                Where Indian Startups Meet Capital, Buyers, and <span class="text-gold-gradient">Verified Scale</span>
              </h1>

              <p class="text-slate fs-6 mb-4" style="max-width: 520px; line-height: 1.65;">
                A unified capital and enterprise procurement platform for Indian founders, accredited venture investors, and corporate buyers — backed by statutory verification and private data rooms.
              </p>

              <div class="d-flex flex-wrap align-items-center gap-3 mb-4">
                @if (authService.isAuthenticated()) {
                  <a [routerLink]="authService.getDashboardRoute()" class="btn btn-gold btn-lg">
                    <span>Open Dashboard</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                  </a>
                } @else {
                  <a routerLink="/register" class="btn btn-gold btn-lg">
                    <span>Create Account</span>
                    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
                  </a>
                }
                <a routerLink="/explore-startups" class="btn btn-outline-navy btn-lg">
                  Explore Verified Startups
                </a>
              </div>

              <!-- Platform Pillars (Genuine Architecture Anchors) -->
              <div class="row g-3 pt-4 border-top">
                <div class="col-4">
                  <div class="fw-semibold text-navy small">MCA &amp; DPIIT</div>
                  <div class="text-muted" style="font-size: 0.76rem;">Statutory screening</div>
                </div>
                <div class="col-4">
                  <div class="fw-semibold text-navy small">Private Vault</div>
                  <div class="text-muted" style="font-size: 0.76rem;">Audited pitch decks</div>
                </div>
                <div class="col-4">
                  <div class="fw-semibold text-navy small">INR Billing</div>
                  <div class="text-muted" style="font-size: 0.76rem;">18% GST invoicing</div>
                </div>
              </div>
            </div>

            <!-- Right Editorial Showcase Frame -->
            <div class="col-lg-6">
              <div class="vb-hero-frame vb-surface p-2">
                <div class="rounded-3 overflow-hidden position-relative">
                  <img
                    src="/images/hero-meeting.jpg"
                    alt="Indian startup founders and investors collaborating"
                    class="w-100 object-fit-cover d-block"
                    style="height: 390px;"
                    onerror="this.src='/sample_reference.jpg'"
                  />
                </div>
                <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-2 mt-1">
                  <div class="d-flex align-items-center gap-2">
                    <span class="status-badge status-verified">MCA Verified Workflow</span>
                    <span class="text-muted small">CIN / LLPIN &amp; Company PAN</span>
                  </div>
                  <span class="text-navy fw-semibold small tabular-nums">
                    @if (featuredStartups().length > 0) {
                      {{ featuredStartups().length }} Featured Ventures Live
                    } @else {
                      Live Venture Directory
                    }
                  </span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </section>

      <!-- INTERACTIVE ROLE CAPABILITY SWITCHER -->
      <section class="py-5 border-top border-bottom" style="background-color: var(--vb-surface);">
        <div class="container-xl py-3">
          <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-end gap-3 mb-4">
            <div>
              <div class="vb-eyebrow">Built For Every Stakeholder</div>
              <h2 class="fw-bold text-navy mb-0" style="letter-spacing: -0.025em;">
                One Platform, Four Dedicated Workspaces
              </h2>
            </div>

            <div class="vb-segmented">
              <button type="button" class="btn btn-sm" [class.active]="activeRole() === 'FOUNDER'" (click)="activeRole.set('FOUNDER')">Founders</button>
              <button type="button" class="btn btn-sm" [class.active]="activeRole() === 'INVESTOR'" (click)="activeRole.set('INVESTOR')">Investors</button>
              <button type="button" class="btn btn-sm" [class.active]="activeRole() === 'CUSTOMER'" (click)="activeRole.set('CUSTOMER')">Enterprise Buyers</button>
              <button type="button" class="btn btn-sm" [class.active]="activeRole() === 'GOVERNANCE'" (click)="activeRole.set('GOVERNANCE')">Governance</button>
            </div>
          </div>

          <div class="vb-surface p-4 p-lg-5" style="background-color: var(--vb-surface-subtle);">
            @switch (activeRole()) {
              @case ('FOUNDER') {
                <div class="row align-items-center g-4">
                  <div class="col-lg-7">
                    <span class="badge-gold-subtle mb-2">Founder Workspace</span>
                    <h3 class="fw-bold text-navy mb-2">Raise Capital with Controlled Confidentiality</h3>
                    <p class="text-slate mb-4">
                      Register your corporate entity, complete MCA/DPIIT statutory verification, manage private PDF pitch decks with investor-by-investor revocation and audit logs, and showcase B2B products directly to enterprise buyers.
                    </p>
                    <a routerLink="/register" class="btn btn-gold btn-sm">Launch Founder Profile</a>
                  </div>
                  <div class="col-lg-5">
                    <div class="d-flex flex-column gap-2">
                      <div class="vb-surface p-3 d-flex justify-content-between align-items-center">
                        <span class="small fw-semibold text-navy">Pitch Deck Vault</span>
                        <span class="status-badge status-verified">Access Audited</span>
                      </div>
                      <div class="vb-surface p-3 d-flex justify-content-between align-items-center">
                        <span class="small fw-semibold text-navy">Razorpay INR Subscriptions</span>
                        <span class="status-badge status-active">GST Invoiced</span>
                      </div>
                      <div class="vb-surface p-3 d-flex justify-content-between align-items-center">
                        <span class="small fw-semibold text-navy">1-on-1 Investor Appointments</span>
                        <span class="status-badge status-completed">IST Scheduled</span>
                      </div>
                    </div>
                  </div>
                </div>
              }
              @case ('INVESTOR') {
                <div class="row align-items-center g-4">
                  <div class="col-lg-7">
                    <span class="badge-investor-tag badge rounded-pill px-2 py-1 mb-2" style="font-size: 0.72rem;">Investor Desk</span>
                    <h3 class="fw-bold text-navy mb-2">Diligence-Ready Indian Deal Flow</h3>
                    <p class="text-slate mb-4">
                      Filter startups by industry, stage, city, and verification status. Request confidential pitch decks, manage saved watchlists inside one unified discovery desk, and track investment interests and portfolio commitments.
                    </p>
                    <a routerLink="/explore-startups" class="btn btn-navy btn-sm">Browse Deal Flow</a>
                  </div>
                  <div class="col-lg-5">
                    <div class="d-flex flex-column gap-2">
                      <div class="vb-surface p-3 d-flex justify-content-between align-items-center">
                        <span class="small fw-semibold text-navy">Statutory Screening</span>
                        <span class="status-badge status-verified">CIN &amp; PAN Checked</span>
                      </div>
                      <div class="vb-surface p-3 d-flex justify-content-between align-items-center">
                        <span class="small fw-semibold text-navy">Authorized Pitch Decks</span>
                        <span class="status-badge status-accepted">Private Signed Access</span>
                      </div>
                      <div class="vb-surface p-3 d-flex justify-content-between align-items-center">
                        <span class="small fw-semibold text-navy">Portfolio &amp; Watchlist</span>
                        <span class="status-badge status-completed">Real-Time Sync</span>
                      </div>
                    </div>
                  </div>
                </div>
              }
              @case ('CUSTOMER') {
                <div class="row align-items-center g-4">
                  <div class="col-lg-7">
                    <span class="badge-customer-tag badge rounded-pill px-2 py-1 mb-2" style="font-size: 0.72rem;">Enterprise Procurement</span>
                    <h3 class="fw-bold text-navy mb-2">Source Vetted Startup Products &amp; B2B Solutions</h3>
                    <p class="text-slate mb-4">
                      Discover software, AI, and enterprise solutions built by verified Indian startups. Submit structured procurement RFPs, book live product demonstrations, and track vendor conversations cleanly.
                    </p>
                    <a routerLink="/explore-products" class="btn btn-gold btn-sm">Open Product Marketplace</a>
                  </div>
                  <div class="col-lg-5">
                    <div class="d-flex flex-column gap-2">
                      <div class="vb-surface p-3 d-flex justify-content-between align-items-center">
                        <span class="small fw-semibold text-navy">Live Product Demos</span>
                        <span class="status-badge status-completed">Direct Booking</span>
                      </div>
                      <div class="vb-surface p-3 d-flex justify-content-between align-items-center">
                        <span class="small fw-semibold text-navy">Procurement RFPs</span>
                        <span class="status-badge status-active">Tracked Enquiries</span>
                      </div>
                      <div class="vb-surface p-3 d-flex justify-content-between align-items-center">
                        <span class="small fw-semibold text-navy">Saved Shortlist</span>
                        <span class="status-badge status-accepted">Side-by-Side Review</span>
                      </div>
                    </div>
                  </div>
                </div>
              }
              @case ('GOVERNANCE') {
                <div class="row align-items-center g-4">
                  <div class="col-lg-7">
                    <span class="badge-admin-tag badge rounded-pill px-2 py-1 mb-2" style="font-size: 0.72rem;">Admin &amp; Compliance</span>
                    <h3 class="fw-bold text-navy mb-2">Verification Governance &amp; Support Operations</h3>
                    <p class="text-slate mb-4">
                      Dedicated verification desk for reviewing CIN/LLPIN, PAN, and DPIIT certificates, user and startup governance, Razorpay subscription oversight, and integrated support ticket resolution.
                    </p>
                    <a routerLink="/admin/login" class="btn btn-navy btn-sm">Admin Portal</a>
                  </div>
                  <div class="col-lg-5">
                    <div class="d-flex flex-column gap-2">
                      <div class="vb-surface p-3 d-flex justify-content-between align-items-center">
                        <span class="small fw-semibold text-navy">Entity Verification Queue</span>
                        <span class="status-badge status-under-review">Audit Trail</span>
                      </div>
                      <div class="vb-surface p-3 d-flex justify-content-between align-items-center">
                        <span class="small fw-semibold text-navy">Support Ticket Desk</span>
                        <span class="status-badge status-active">SLA Tracked</span>
                      </div>
                      <div class="vb-surface p-3 d-flex justify-content-between align-items-center">
                        <span class="small fw-semibold text-navy">Platform Revenue &amp; GST</span>
                        <span class="status-badge status-verified">Verified Ledger</span>
                      </div>
                    </div>
                  </div>
                </div>
              }
            }
          </div>
        </div>
      </section>

      <!-- FEATURED VERIFIED STARTUPS -->
      <section class="py-5">
        <div class="container-xl py-3">
          <div class="d-flex flex-column flex-md-row align-items-md-end justify-content-between gap-3 mb-4">
            <div>
              <div class="vb-eyebrow">Curated Directory</div>
              <h2 class="fw-bold text-navy mb-0" style="letter-spacing: -0.025em;">Featured Indian Startups</h2>
            </div>
            <a routerLink="/explore-startups" class="btn btn-outline-navy btn-sm">
              <span>View All Startups</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
            </a>
          </div>

          @if (isLoadingFeatured()) {
            <div class="row g-4">
              @for (n of [1, 2, 3]; track n) {
                <div class="col-lg-4 col-md-6">
                  <div class="vb-surface p-4" style="height: 250px;">
                    <div class="vb-skeleton mb-3" style="width: 40%; height: 20px;"></div>
                    <div class="vb-skeleton mb-2" style="width: 75%; height: 24px;"></div>
                    <div class="vb-skeleton mb-4" style="width: 100%; height: 42px;"></div>
                    <div class="vb-skeleton" style="width: 100%; height: 56px;"></div>
                  </div>
                </div>
              }
            </div>
          } @else if (featuredStartups().length === 0) {
            <div class="vb-empty-state">
              <h5 class="fw-semibold text-navy mb-1">Startups Directory Ready</h5>
              <p class="text-slate small mb-3">Explore published ventures or register your startup to appear here.</p>
              <a routerLink="/explore-startups" class="btn btn-gold btn-sm">Browse Directory</a>
            </div>
          } @else {
            <div class="row g-4">
              @for (startup of featuredStartups(); track startup.id) {
                <div class="col-lg-4 col-md-6">
                  <div class="vb-surface vb-dash-card-hover h-100 p-4 d-flex flex-column justify-content-between">
                    <div>
                      <div class="d-flex align-items-center justify-content-between gap-2 mb-3">
                        <span class="badge bg-light text-navy border px-2 py-1 rounded-pill" style="font-size: 0.72rem;">
                          {{ startup.industry }}
                        </span>
                        @if (startup.verificationStatus === 'VERIFIED') {
                          <span class="status-badge status-verified">MCA Verified</span>
                        }
                      </div>

                      <h5 class="fw-bold text-navy mb-1">{{ startup.name }}</h5>
                      <p class="text-slate small mb-3 text-truncate-2" style="min-height: 40px;">
                        {{ startup.shortDescription }}
                      </p>

                      <div class="vb-subtle-card border rounded-3 p-3 mb-3">
                        <div class="d-flex justify-content-between align-items-center small mb-1">
                          <span class="text-muted">Funding Target</span>
                          <strong class="text-navy tabular-nums">{{ startup.fundingAmountRequired | inrCurrency:true }}</strong>
                        </div>
                        <div class="d-flex justify-content-between align-items-center small">
                          <span class="text-muted">Stage</span>
                          <span class="fw-semibold text-navy">{{ startup.fundingStage || 'Seed' }}</span>
                        </div>
                      </div>
                    </div>

                    <div class="d-flex align-items-center justify-content-between pt-3 border-top">
                      <span class="text-muted small d-inline-flex align-items-center gap-1">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
                        <span>{{ startup.city || startup.headquarters || 'India' }}</span>
                      </span>
                      <a routerLink="/explore-startups" class="small fw-semibold text-gold text-decoration-none">
                        View Venture →
                      </a>
                    </div>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      </section>

      <!-- WORKFLOW ARCHITECTURE -->
      <section class="py-5 border-top" style="background-color: var(--vb-surface);">
        <div class="container-xl py-3">
          <div class="mb-4">
            <div class="vb-eyebrow">Workflow</div>
            <h2 class="fw-bold text-navy mb-0" style="letter-spacing: -0.025em;">From Verification to Term Sheet</h2>
          </div>
          <div class="row g-4">
            <div class="col-md-4">
              <div class="vb-surface p-4 h-100" style="background-color: var(--vb-surface-subtle);">
                <div class="font-monospace text-gold fw-semibold small mb-2">01 / STATUTORY ONBOARDING</div>
                <h5 class="fw-bold text-navy mb-2">Verify Legal Entity</h5>
                <p class="text-slate small mb-0">Submit MCA CIN/LLPIN, corporate PAN, and DPIIT recognition for structured admin verification before publishing deals.</p>
              </div>
            </div>
            <div class="col-md-4">
              <div class="vb-surface p-4 h-100" style="background-color: var(--vb-surface-subtle);">
                <div class="font-monospace text-gold fw-semibold small mb-2">02 / CONTROLLED DISCLOSURE</div>
                <h5 class="fw-bold text-navy mb-2">Manage Pitch Access</h5>
                <p class="text-slate small mb-0">Store confidential pitch decks in private storage with per-investor approval, instant access revocation, and immutable access logs.</p>
              </div>
            </div>
            <div class="col-md-4">
              <div class="vb-surface p-4 h-100" style="background-color: var(--vb-surface-subtle);">
                <div class="font-monospace text-gold fw-semibold small mb-2">03 / CAPITAL &amp; COMMERCE</div>
                <h5 class="fw-bold text-navy mb-2">Close &amp; Scale</h5>
                <p class="text-slate small mb-0">Schedule diligence calls, handle enterprise RFP demos, and manage Razorpay INR subscriptions with GST invoices.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

    </div>
  `,
  styles: [`
    .vb-hero {
      background:
        radial-gradient(60% 60% at 85% 15%, var(--vb-accent-tint), transparent 70%),
        var(--vb-canvas);
    }
    .vb-hero-headline {
      font-size: clamp(2.1rem, 4.2vw, 3.25rem);
      font-weight: 700;
      line-height: 1.1;
      letter-spacing: -0.03em;
    }
    .vb-live-dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background-color: var(--vb-accent-bright);
    }
    .vb-hero-frame {
      border-radius: var(--vb-radius-lg);
      box-shadow: var(--vb-shadow-md);
    }
  `]
})
export class LandingComponent implements OnInit {
  authService = inject(AuthService);
  private startupService = inject(StartupService);
  featuredStartups = signal<Startup[]>([]);
  isLoadingFeatured = signal<boolean>(true);
  activeRole = signal<EcosystemRoleTab>('FOUNDER');

  ngOnInit(): void {
    this.startupService.getFeaturedStartups().subscribe({
      next: (res) => {
        this.isLoadingFeatured.set(false);
        if (res.success && res.data) {
          this.featuredStartups.set(res.data);
        }
      },
      error: () => {
        this.isLoadingFeatured.set(false);
      }
    });
  }
}
