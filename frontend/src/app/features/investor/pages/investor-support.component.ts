import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SupportTicketsPanelComponent } from '../../../shared/components/support-tickets-panel/support-tickets-panel.component';

@Component({
  selector: 'app-investor-support',
  standalone: true,
  imports: [CommonModule, SupportTicketsPanelComponent],
  template: `
    <div class="investor-support-page">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Investor Concierge & Deal Desk</h3>
          <p class="text-slate small mb-0">Legal diligence support, SEBI compliance, syndication assistance, and 24/7 partner advisory</p>
        </div>
        <div class="mt-3 mt-md-0">
          <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2">
            Dedicated Partner SLA: 1 Hour
          </span>
        </div>
      </div>

      <div class="row g-4 mb-4">
        <div class="col-md-4">
          <div class="card border-0 shadow-sm rounded-4 p-4 vb-dash-card h-100">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="support-icon-pill bg-success-subtle text-success">⚖️</div>
              <div>
                <h6 class="fw-bold text-navy mb-0">Statutory Diligence Desk</h6>
                <small class="text-slate">MCA CIN & ROC Audits</small>
              </div>
            </div>
            <p class="text-slate small mb-3">Request authenticated Ministry of Corporate Affairs filings, PAS-3 records, and certified cap tables.</p>
            <a href="mailto:diligence@venturebridge.in" class="btn btn-outline-secondary btn-sm rounded-pill mt-auto">
              Contact Diligence Desk
            </a>
          </div>
        </div>

        <div class="col-md-4">
          <div class="card border-0 shadow-sm rounded-4 p-4 vb-dash-card h-100">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="support-icon-pill bg-primary-subtle text-primary">🤝</div>
              <div>
                <h6 class="fw-bold text-navy mb-0">Syndication & Co-Investment</h6>
                <small class="text-slate">Lead & Follow Checks</small>
              </div>
            </div>
            <p class="text-slate small mb-3">Looking to co-invest with institutional VCs or form a special purpose vehicle (SPV) for a round?</p>
            <a href="mailto:syndicates@venturebridge.in" class="btn btn-outline-secondary btn-sm rounded-pill mt-auto">
              Syndicate Advisory
            </a>
          </div>
        </div>

        <div class="col-md-4">
          <div class="card border-0 shadow-sm rounded-4 p-4 vb-dash-card h-100">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="support-icon-pill bg-warning-subtle text-warning">🛡️</div>
              <div>
                <h6 class="fw-bold text-navy mb-0">SEBI / AIF Accreditation</h6>
                <small class="text-slate">Regulatory Support</small>
              </div>
            </div>
            <p class="text-slate small mb-3">Guidance regarding angel fund taxation, Section 56(2)(viib) angel tax exemptions, and SEBI norms.</p>
            <a href="mailto:legal@venturebridge.in" class="btn btn-outline-secondary btn-sm rounded-pill mt-auto">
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
          <div class="card border-0 shadow-sm rounded-4 p-4 vb-dash-card">
            <h5 class="fw-bold text-navy mb-3">Investor FAQs</h5>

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
                <h6 class="accordion-header fw-semibold text-navy">How do I access confidential pitch decks?</h6>
                <div class="accordion-body px-0 pt-1 pb-2 text-slate small">
                  Click "Request Pitch" or visit "Pitch Deck Requests". Founders approve institutional access directly or upon NDA execution.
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
