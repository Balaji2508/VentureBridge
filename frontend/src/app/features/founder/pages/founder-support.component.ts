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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Founder Help & Support Desk</h3>
          <p class="text-slate small mb-0">Statutory guidance, MCA compliance support, and 24/7 dedicated venture assistance</p>
        </div>
        <div class="mt-3 mt-md-0 d-flex gap-2">
          <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2">
            Priority SLA: &lt; 2 Hours
          </span>
        </div>
      </div>

      <!-- Quick Contact Cards -->
      <div class="row g-4 mb-4">
        <div class="col-md-4">
          <div class="card border-0 shadow-sm rounded-4 p-4 h-100 vb-dash-card">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="support-icon-pill bg-primary-subtle text-primary">🛡️</div>
              <div>
                <h6 class="fw-bold text-navy mb-0">MCA Verification Help</h6>
                <small class="text-slate">CIN, PAN & Incorporation</small>
              </div>
            </div>
            <p class="text-slate small mb-3">Need assistance with Ministry of Corporate Affairs CIN validation or DPIIT recognition certificates?</p>
            <a href="mailto:compliance@venturebridge.in" class="btn btn-outline-secondary btn-sm rounded-pill mt-auto">
              Email Compliance Desk
            </a>
          </div>
        </div>

        <div class="col-md-4">
          <div class="card border-0 shadow-sm rounded-4 p-4 h-100 vb-dash-card">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="support-icon-pill bg-warning-subtle text-warning">💳</div>
              <div>
                <h6 class="fw-bold text-navy mb-0">Billing & GST Queries</h6>
                <small class="text-slate">Razorpay, Invoices, GST</small>
              </div>
            </div>
            <p class="text-slate small mb-3">Questions about GST invoices, annual subscription plans, or Razorpay payment receipts?</p>
            <a href="mailto:billing@venturebridge.in" class="btn btn-outline-secondary btn-sm rounded-pill mt-auto">
              Billing Support
            </a>
          </div>
        </div>

        <div class="col-md-4">
          <div class="card border-0 shadow-sm rounded-4 p-4 h-100 vb-dash-card">
            <div class="d-flex align-items-center gap-3 mb-3">
              <div class="support-icon-pill bg-success-subtle text-success">🤝</div>
              <div>
                <h6 class="fw-bold text-navy mb-0">Investor Matchmaking</h6>
                <small class="text-slate">Pitch Decks & Deal Rooms</small>
              </div>
            </div>
            <p class="text-slate small mb-3">Assistance with structuring your valuation round or connecting with verified Indian angel networks.</p>
            <a href="mailto:deals@venturebridge.in" class="btn btn-outline-secondary btn-sm rounded-pill mt-auto">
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
          <div class="card border-0 shadow-sm rounded-4 p-4 vb-dash-card">
            <h5 class="fw-bold text-navy mb-3">Frequently Asked Questions</h5>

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
      q: 'How do Razorpay subscription payments and GST work?',
      a: 'All plans are priced in Indian Rupees (₹) with 18% GST itemized transparently. Payments are processed securely via Razorpay Checkout supporting UPI, Net Banking, and Cards. Tax invoices are instantly generated under "Payment History".',
      category: 'BILLING'
    },
    {
      q: 'Who can view my pitch deck?',
      a: 'Your pitch deck is stored securely in our vault. Only accredited investors registered with VentureBridge who request pitch access and are approved can view your deck.',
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
