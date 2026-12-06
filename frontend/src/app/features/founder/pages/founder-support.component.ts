import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SupportTicketsPanelComponent } from '../../../shared/components/support-tickets-panel/support-tickets-panel.component';

interface FaqItem {
  q: string;
  a: string;
  category: string;
}

@Component({
  selector: 'app-founder-support',
  standalone: true,
  imports: [CommonModule, SupportTicketsPanelComponent],
  template: `
    <div class="founder-support-page">
      <!-- Header -->
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Support &amp; Compliance</div>
          <h1 class="vb-page-title">Founder Help &amp; Support Desk</h1>
          <p class="vb-page-subtitle">Statutory guidance, billing help, and tracked Admin support tickets</p>
        </div>
        <div class="d-flex gap-2">
          <span class="status-badge status-accepted">Priority SLA: &lt; 2 Hours</span>
        </div>
      </div>

      <!-- Quick Contact Cards -->
      <div class="row g-4 mb-4">
        <div class="col-md-4">
          <div class="vb-surface p-4 h-100 d-flex flex-column">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="vb-kpi-icon vb-kpi-icon-sapphire">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              </div>
              <div>
                <h6 class="fw-semibold text-navy mb-0">MCA Verification Help</h6>
                <small class="text-muted">CIN, PAN &amp; Incorporation</small>
              </div>
            </div>
            <p class="text-slate small mb-3">Need assistance with Ministry of Corporate Affairs CIN validation or DPIIT recognition certificates?</p>
            <a href="mailto:compliance@venturebridge.in" class="btn btn-pill-subtle btn-sm mt-auto align-self-start">
              Email Compliance Desk
            </a>
          </div>
        </div>

        <div class="col-md-4">
          <div class="vb-surface p-4 h-100 d-flex flex-column">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="vb-kpi-icon vb-kpi-icon-amber">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="5" width="20" height="14" rx="2"/><line x1="2" y1="10" x2="22" y2="10"/></svg>
              </div>
              <div>
                <h6 class="fw-semibold text-navy mb-0">Billing &amp; GST Queries</h6>
                <small class="text-muted">Subscriptions, Invoices, GST</small>
              </div>
            </div>
            <p class="text-slate small mb-3">Questions about GST invoices, annual subscription plans, or billing confirmation status?</p>
            <a href="mailto:billing@venturebridge.in" class="btn btn-pill-subtle btn-sm mt-auto align-self-start">
              Billing Support
            </a>
          </div>
        </div>

        <div class="col-md-4">
          <div class="vb-surface p-4 h-100 d-flex flex-column">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="vb-kpi-icon vb-kpi-icon-emerald">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
              </div>
              <div>
                <h6 class="fw-semibold text-navy mb-0">Investor Matchmaking</h6>
                <small class="text-muted">Startup Ideas &amp; Deal Rooms</small>
              </div>
            </div>
            <p class="text-slate small mb-3">Assistance with structuring your valuation round or connecting with verified Indian angel networks.</p>
            <a href="mailto:deals@venturebridge.in" class="btn btn-pill-subtle btn-sm mt-auto align-self-start">
              Venture Concierge
            </a>
          </div>
        </div>
      </div>

      <div class="row g-4">
        <!-- Real Tracked Support Tickets & Complaints -->
        <div class="col-12">
          <app-support-tickets-panel title="Founder Support & Statutory Help" defaultCategory="VERIFICATION"></app-support-tickets-panel>
        </div>

        <!-- Frequently Asked Questions -->
        <div class="col-12">
          <div class="vb-surface p-4">
            <h5 class="fw-semibold text-navy mb-3">Frequently Asked Questions</h5>

            <div class="accordion accordion-flush" id="faqAccordion">
              @for (faq of faqs; track $index) {
                <div class="accordion-item bg-transparent border-bottom py-2" style="border-color: var(--border-color) !important;">
                  <h2 class="accordion-header">
                    <button
                      class="accordion-button px-0 fw-semibold text-navy bg-transparent"
                      [class.collapsed]="expandedIndex() !== $index"
                      [attr.aria-expanded]="expandedIndex() === $index"
                      type="button"
                      (click)="toggleFaq($index)">
                      {{ faq.q }}
                    </button>
                  </h2>
                  @if (expandedIndex() === $index) {
                    <div class="accordion-body px-0 pt-1 pb-3 text-slate small">
                      {{ faq.a }}
                    </div>
                  }
                </div>
              }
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
    .accordion-button {
      box-shadow: none !important;
      transition: color 0.2s ease, background-color 0.2s ease;
    }
    .accordion-button:hover,
    .accordion-button:not(.collapsed) {
      color: #C58A28 !important;
      background-color: rgba(197, 138, 40, 0.08) !important;
    }
    :host-context([data-theme="dark"]) .card,
    :host-context([data-bs-theme="dark"]) .card,
    :host-context(.dark-theme) .card {
      background-color: #1C2638 !important;
      border-color: #344155 !important;
      color: #F5F7FA !important;
    }
    :host-context([data-theme="dark"]) .accordion-button,
    :host-context([data-bs-theme="dark"]) .accordion-button,
    :host-context(.dark-theme) .accordion-button {
      color: #F5F7FA !important;
    }
    :host-context([data-theme="dark"]) .accordion-button:hover,
    :host-context([data-theme="dark"]) .accordion-button:not(.collapsed),
    :host-context([data-bs-theme="dark"]) .accordion-button:hover,
    :host-context([data-bs-theme="dark"]) .accordion-button:not(.collapsed),
    :host-context(.dark-theme) .accordion-button:hover,
    :host-context(.dark-theme) .accordion-button:not(.collapsed) {
      color: #E9B85F !important;
      background-color: rgba(233, 184, 95, 0.12) !important;
    }
    :host-context([data-theme="dark"]) .accordion-button::after,
    :host-context([data-bs-theme="dark"]) .accordion-button::after,
    :host-context(.dark-theme) .accordion-button::after {
      filter: invert(1) brightness(1.5) !important;
    }
    :host-context([data-theme="dark"]) .accordion-body,
    :host-context([data-bs-theme="dark"]) .accordion-body,
    :host-context(.dark-theme) .accordion-body {
      color: #AAB5C5 !important;
    }
  `]
})
export class FounderSupportComponent {
  ticketCategory = 'VERIFICATION';
  ticketSubject = '';
  ticketMessage = '';
  ticketAttempted = false;
  ticketSubmitted = signal(false);
  ticketId = signal(Math.floor(100000 + Math.random() * 900000));
  expandedIndex = signal<number | null>(0);

  faqs: FaqItem[] = [
    {
      q: 'Why is startup statutory verification mandatory for fundraising?',
      a: 'In compliance with Indian corporate governance standards, SEBI venture capital guidelines, and the Companies Act 2013, only verified entities with an authenticated 21-digit MCA CIN, valid PAN, and DPIIT recognition can access the fundraising and term sheet deal room to protect accredited investors.',
      category: 'VERIFICATION'
    },
    {
      q: 'How long does MCA and DPIIT verification take?',
      a: 'The SuperAdmin compliance desk processes verification requests within 24 to 48 business hours. You can track real-time audit history under "Startup Verification".',
      category: 'VERIFICATION'
    },
    {
      q: 'How do subscription requests, manual billing, and GST invoices work?',
      a: 'All plans are priced in Indian Rupees (₹) with 18% GST itemized transparently. Submitting a plan upgrade creates a PENDING_PAYMENT request reference; once billing verification completes, your membership activates and tax invoices appear under "Payment History".',
      category: 'BILLING'
    },
    {
      q: 'Who can view my approved startup idea submission?',
      a: 'Only startup ideas reviewed and approved by the VentureBridge Admin team are published. Investors see your structured Sections A–H profile and INR funding needs, while enterprise customers only see product-facing innovation details.',
      category: 'FUNDRAISING'
    }
  ];

  toggleFaq(index: number): void {
    this.expandedIndex.set(this.expandedIndex() === index ? null : index);
  }

  submitTicket(form?: any): void {
    this.ticketAttempted = true;
    if (!this.ticketSubject.trim() || !this.ticketMessage.trim() || form?.invalid) return;
    this.ticketId.set(Math.floor(100000 + Math.random() * 900000));
    this.ticketSubmitted.set(true);
  }

  resetTicket(): void {
    this.ticketSubject = '';
    this.ticketMessage = '';
    this.ticketAttempted = false;
    this.ticketSubmitted.set(false);
  }
}
