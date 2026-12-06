import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SupportTicketsPanelComponent } from '../../../shared/components/support-tickets-panel/support-tickets-panel.component';

@Component({
  selector: 'app-investor-support',
  standalone: true,
  imports: [CommonModule, SupportTicketsPanelComponent],
  template: `
    <div class="investor-support-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Advisory Desk</span>
          <h1 class="vb-page-title">Investor Concierge &amp; Deal Desk</h1>
          <p class="vb-page-subtitle">Legal diligence support, SEBI compliance, syndication assistance, and partner advisory</p>
        </div>
        <div>
          <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2">
            Dedicated Partner SLA: 1 Hour
          </span>
        </div>
      </div>

      <div class="row g-4 mb-4">
        <div class="col-md-4">
          <div class="vb-surface p-4 h-100 d-flex flex-column">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="vb-kpi-icon-sm vb-kpi-icon-emerald">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 3v18"></path><path d="m19 8 3 8a5 5 0 0 1-6 0z"></path><path d="m5 8-3 8a5 5 0 0 0 6 0z"></path><path d="M7 21h10"></path><path d="M3 7h18"></path></svg>
              </div>
              <div>
                <h6 class="fw-semibold text-navy mb-0">Statutory Diligence Desk</h6>
                <small class="text-slate">MCA CIN &amp; ROC Audits</small>
              </div>
            </div>
            <p class="text-slate small mb-3">Request authenticated Ministry of Corporate Affairs filings, PAS-3 records, and certified cap tables.</p>
            <a href="mailto:diligence@venturebridge.in" class="btn btn-outline-navy btn-sm mt-auto align-self-start">
              Contact Diligence Desk
            </a>
          </div>
        </div>

        <div class="col-md-4">
          <div class="vb-surface p-4 h-100 d-flex flex-column">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="vb-kpi-icon-sm vb-kpi-icon-blue">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
              </div>
              <div>
                <h6 class="fw-semibold text-navy mb-0">Syndication &amp; Co-Investment</h6>
                <small class="text-slate">Lead &amp; Follow Checks</small>
              </div>
            </div>
            <p class="text-slate small mb-3">Looking to co-invest with institutional VCs or form a special purpose vehicle (SPV) for a round?</p>
            <a href="mailto:syndicates@venturebridge.in" class="btn btn-outline-navy btn-sm mt-auto align-self-start">
              Syndicate Advisory
            </a>
          </div>
        </div>

        <div class="col-md-4">
          <div class="vb-surface p-4 h-100 d-flex flex-column">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="vb-kpi-icon-sm vb-kpi-icon-gold">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="m9 12 2 2 4-4"></path></svg>
              </div>
              <div>
                <h6 class="fw-semibold text-navy mb-0">SEBI / AIF Accreditation</h6>
                <small class="text-slate">Regulatory Support</small>
              </div>
            </div>
            <p class="text-slate small mb-3">Guidance regarding angel fund taxation, Section 56(2)(viib) angel tax exemptions, and SEBI norms.</p>
            <a href="mailto:legal@venturebridge.in" class="btn btn-outline-navy btn-sm mt-auto align-self-start">
              Regulatory Counsel
            </a>
          </div>
        </div>
      </div>

      <div class="row g-4">
        <div class="col-12">
          <app-support-tickets-panel title="Investor Deal Desk &amp; Support Tickets" defaultCategory="APPOINTMENTS_MEETINGS"></app-support-tickets-panel>
        </div>

        <!-- FAQ -->
        <div class="col-12">
          <div class="vb-surface p-4">
            <h5 class="fw-semibold text-navy mb-3">Investor FAQs</h5>

            <div class="accordion accordion-flush bg-transparent" id="investorFaqAccordion">
              <div class="accordion-item bg-transparent border-bottom py-2">
                <h6 class="accordion-header fw-semibold text-navy">How are startup valuations audited on VentureBridge?</h6>
                <div class="accordion-body px-0 pt-1 pb-2 text-slate small">
                  Valuations posted in the fundraising room are backed by verified MCA authorized share capital records and founder disclosure filings.
                </div>
              </div>
              <div class="accordion-item bg-transparent border-bottom py-2">
                <h6 class="accordion-header fw-semibold text-navy">Can I invite my syndicate partners to a pitch meeting?</h6>
                <div class="accordion-body px-0 pt-1 pb-2 text-slate small">
                  Yes, each confirmed appointment provides a secure Google Meet link that can be shared with your investment committee and partners.
                </div>
              </div>
              <div class="accordion-item bg-transparent py-2">
                <h6 class="accordion-header fw-semibold text-navy">How do I evaluate startup ideas and schedule a meeting?</h6>
                <div class="accordion-body px-0 pt-1 pb-2 text-slate small">
                  Explore approved startup ideas under "Explore Startups", review full Sections A–H profiles, express interest, and request a meeting directly under "Meetings".
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .support-icon-pill {
      width: 44px;
      height: 44px;
      border-radius: 12px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.25rem;
    }
    .accordion,
    .accordion-item,
    .accordion-button {
      background-color: transparent !important;
    }
    :host-context([data-theme="dark"]) .accordion-header,
    :host-context([data-theme="dark"]) .accordion-button,
    :host-context([data-bs-theme="dark"]) .accordion-header,
    :host-context([data-bs-theme="dark"]) .accordion-button,
    :host-context(.dark-theme) .accordion-header,
    :host-context(.dark-theme) .accordion-button {
      color: #F5F7FA !important;
    }
    :host-context([data-theme="dark"]) .accordion-body,
    :host-context([data-bs-theme="dark"]) .accordion-body,
    :host-context(.dark-theme) .accordion-body {
      color: #AAB5C5 !important;
    }
  `]
})
export class InvestorSupportComponent {}
