import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ProcurementService } from '../../../core/services/procurement.service';
import { StartupService } from '../../../core/services/startup.service';
import { ProductService } from '../../../core/services/product.service';
import { AuthService } from '../../../core/services/auth.service';
import { ProcurementQueryItem } from '../../../core/models/procurement-query.models';
import { Startup } from '../../../core/models/startup.models';
import { Product } from '../../../core/models/product.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { SupportTicketsPanelComponent } from '../../../shared/components/support-tickets-panel/support-tickets-panel.component';

@Component({
  selector: 'app-customer-support',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, IstDatePipe, InrCurrencyPipe, SupportTicketsPanelComponent],
  template: `
    <div class="customer-support-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Procurement Helpdesk</span>
          <h1 class="vb-page-title">Customer Procurement &amp; Enterprise Support</h1>
          <p class="vb-page-subtitle">Assistance with vendor due diligence, demo coordination, custom pricing RFPs, and enterprise SLAs</p>
        </div>
        <div class="d-flex gap-2">
          <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2">
            Enterprise SLA: &lt; 2 Hours
          </span>
        </div>
      </div>

      <!-- Quick Action Cards -->
      <div class="row g-4 mb-4">
        <div class="col-md-4">
          <div class="vb-surface p-4 h-100 d-flex flex-column">
            <div class="vb-kpi-icon-sm vb-kpi-icon-emerald mb-3">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="m9 12 2 2 4-4"></path></svg>
            </div>
            <h6 class="fw-semibold text-navy mb-2">Vendor Due Diligence</h6>
            <p class="text-slate small mb-3">Request validation of MCA CIN, DPIIT recognition, GST filing credentials, or ISO compliance for any startup vendor.</p>
            <button type="button" class="btn btn-outline-navy btn-sm mt-auto align-self-start" (click)="setCategory('VENDOR_DILIGENCE')">
              Request Due Diligence
            </button>
          </div>
        </div>

        <div class="col-md-4">
          <div class="vb-surface p-4 h-100 d-flex flex-column">
            <div class="vb-kpi-icon-sm vb-kpi-icon-gold mb-3">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 3h12"></path><path d="M6 8h12"></path><path d="m6 13 8.5 8"></path><path d="M6 13h3"></path><path d="M9 13c6.667 0 6.667-10 0-10"></path></svg>
            </div>
            <h6 class="fw-semibold text-navy mb-2">Custom Pricing &amp; Enterprise RFPs</h6>
            <p class="text-slate small mb-3">Require volume tier licensing, annual enterprise invoicing in INR with 18% GST, or custom on-premise SLA agreements?</p>
            <button type="button" class="btn btn-outline-navy btn-sm mt-auto align-self-start" (click)="setCategory('CUSTOM_PRICING')">
              Submit RFP Query
            </button>
          </div>
        </div>

        <div class="col-md-4">
          <div class="vb-surface p-4 h-100 d-flex flex-column">
            <div class="vb-kpi-icon-sm vb-kpi-icon-blue mb-3">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"></path><circle cx="9" cy="7" r="4"></circle><path d="M22 21v-2a4 4 0 0 0-3-3.87"></path><path d="M16 3.13a4 4 0 0 1 0 7.75"></path></svg>
            </div>
            <h6 class="fw-semibold text-navy mb-2">Demo &amp; Technical Coordination</h6>
            <p class="text-slate small mb-3">Coordinate complex architecture walkthroughs, security questionnaire reviews, or multi-party syndicate trials.</p>
            <button type="button" class="btn btn-outline-navy btn-sm mt-auto align-self-start" (click)="setCategory('DEMO_COORDINATION')">
              Coordination Request
            </button>
          </div>
        </div>
      </div>

      <!-- Procurement Queries Tabs -->
      <div class="vb-surface mb-4 overflow-hidden">
        <div class="border-bottom px-4 pt-3">
          <ul class="nav nav-tabs card-header-tabs border-0 gap-2">
            <li class="nav-item">
              <button
                class="nav-link fw-semibold px-4 py-2"
                [class.active]="activeTab === 'SUBMIT'"
                (click)="activeTab = 'SUBMIT'">
                Submit Procurement Query
              </button>
            </li>
            <li class="nav-item">
              <button
                class="nav-link fw-semibold px-4 py-2 d-flex align-items-center gap-2"
                [class.active]="activeTab === 'HISTORY'"
                (click)="activeTab = 'HISTORY'">
                <span>My Query History</span>
                <span class="badge rounded-pill bg-subtle text-navy border font-mono" style="font-size: 0.7rem;">
                  {{ myQueries().length }}
                </span>
              </button>
            </li>
            <li class="nav-item">
              <button
                class="nav-link fw-semibold px-4 py-2"
                [class.active]="activeTab === 'TICKETS'"
                (click)="activeTab = 'TICKETS'">
                Help &amp; Support Tickets
              </button>
            </li>
          </ul>
        </div>

        <div class="card-body p-4">

          <!-- TAB 1: SUBMISSION FORM -->
          @if (activeTab === 'SUBMIT') {
            @if (submittedSuccess()) {
              <div class="alert alert-success rounded-4 border-0 p-4 text-center my-3">
                <div class="fs-1 text-success mb-2">✓</div>
                <h4 class="fw-bold text-navy mb-2">Procurement Query Logged Successfully!</h4>
                <div class="d-inline-block p-2 px-3 bg-white rounded-pill border mb-3 fw-bold text-navy">
                  Reference ID: <span class="text-gold">{{ lastSubmittedRefId() }}</span>
                </div>
                <p class="text-slate small mb-4" style="max-width: 520px; margin: 0 auto;">
                  Your enterprise requirement has been submitted to the SuperAdmin Procurement & Governance Desk.
                  You will receive an update in your dashboard and notification within 2 business hours.
                </p>
                <div class="d-flex justify-content-center gap-2">
                  <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="activeTab = 'HISTORY'">
                    View in My Query History
                  </button>
                  <button type="button" class="btn btn-gold rounded-pill px-4" (click)="resetForm()">
                    Submit Another Query
                  </button>
                </div>
              </div>
            } @else {
              @if (submissionError()) {
                <div class="alert alert-danger rounded-3 py-2 px-3 small mb-3">
                  {{ submissionError() }}
                </div>
              }

              <form #procForm="ngForm" (ngSubmit)="submitQuery(procForm)" novalidate>
                <div class="row g-3 mb-3">
                  <!-- Query Subject -->
                  <div class="col-md-8">
                    <label class="form-label small fw-semibold text-navy">Query Subject <span class="text-danger">*</span></label>
                    <input
                      type="text"
                      class="form-control rounded-3"
                      [(ngModel)]="formSubject"
                      name="subject"
                      #procSubj="ngModel"
                      placeholder="e.g. Inquiring on SOC-2 compliance & multi-seat license for NexusAI"
                      required
                      [class.is-invalid]="procSubj.invalid && (procSubj.touched || procSubj.dirty || submitAttempted)" />
                    @if (procSubj.invalid && (procSubj.touched || procSubj.dirty || submitAttempted)) {
                      <div class="invalid-feedback d-block small">Please enter a procurement query subject.</div>
                    }
                  </div>

                  <!-- Category -->
                  <div class="col-md-4">
                    <label class="form-label small fw-semibold text-navy">Procurement Category <span class="text-danger">*</span></label>
                    <select class="form-select rounded-3" [(ngModel)]="formCategory" name="category" required>
                      <option value="VENDOR_DILIGENCE">Vendor Diligence & MCA Validation</option>
                      <option value="CUSTOM_PRICING">Custom Enterprise Pricing / INR Quotations</option>
                      <option value="DEMO_COORDINATION">Technical Demo Coordination</option>
                      <option value="RFP_MEDIATION">Formal RFP Mediation</option>
                      <option value="CONTRACT_SLA">Contract, GST & Legal SLA</option>
                      <option value="OTHER">General Procurement Support</option>
                    </select>
                  </div>
                </div>

                <div class="row g-3 mb-3">
                  <!-- Target Startup (Optional) -->
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Target Startup (Optional)</label>
                    <select class="form-select rounded-3" [(ngModel)]="formStartupId" name="startupId">
                      <option [ngValue]="null">-- General Platform / Multiple Vendors --</option>
                      @for (s of availableStartups(); track s.id) {
                        <option [value]="s.id">{{ s.name }} ({{ s.industry || 'Tech' }})</option>
                      }
                    </select>
                  </div>

                  <!-- Target Product (Optional) -->
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Target Solution / Product (Optional)</label>
                    <select class="form-select rounded-3" [(ngModel)]="formProductId" name="productId">
                      <option [ngValue]="null">-- Not Product Specific --</option>
                      @for (p of availableProducts(); track p.id) {
                        <option [value]="p.id">{{ p.name }} ({{ p.startupName }})</option>
                      }
                    </select>
                  </div>
                </div>

                <!-- Requirement Description -->
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Detailed Requirement Description <span class="text-danger">*</span></label>
                  <textarea
                    rows="4"
                    class="form-control rounded-3"
                    [(ngModel)]="formDescription"
                    name="description"
                    #procDesc="ngModel"
                    placeholder="Provide details regarding your enterprise stack, user seat counts, technical questions, or compliance requirements..."
                    required
                    [class.is-invalid]="procDesc.invalid && (procDesc.touched || procDesc.dirty || submitAttempted)"></textarea>
                  @if (procDesc.invalid && (procDesc.touched || procDesc.dirty || submitAttempted)) {
                    <div class="invalid-feedback d-block small">Please enter detailed requirement information.</div>
                  }
                </div>

                <div class="row g-3 mb-3">
                  <!-- Expected Quantity -->
                  <div class="col-md-4">
                    <label class="form-label small fw-semibold text-navy">Expected Seats / Quantity (Optional)</label>
                    <input
                      type="number"
                      class="form-control rounded-3"
                      [(ngModel)]="formQuantity"
                      name="quantity"
                      placeholder="e.g. 50"
                      min="1" />
                  </div>

                  <!-- Budget INR -->
                  <div class="col-md-4">
                    <label class="form-label small fw-semibold text-navy">Expected Budget in INR (Optional)</label>
                    <div class="input-group">
                      <span class="input-group-text bg-light text-navy">₹</span>
                      <input
                        type="number"
                        class="form-control rounded-end-3"
                        [(ngModel)]="formBudgetInr"
                        name="budgetInr"
                        placeholder="e.g. 250000"
                        min="0" />
                    </div>
                  </div>

                  <!-- Delivery Timeline -->
                  <div class="col-md-4">
                    <label class="form-label small fw-semibold text-navy">Required Timeline (Optional)</label>
                    <input
                      type="text"
                      class="form-control rounded-3"
                      [(ngModel)]="formTimeline"
                      name="timeline"
                      placeholder="e.g. Immediate, Q1 2026, 30 Days" />
                  </div>
                </div>

                <div class="row g-3 mb-4">
                  <!-- Contact Email -->
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Contact Email</label>
                    <input
                      type="email"
                      class="form-control rounded-3"
                      [(ngModel)]="formContactEmail"
                      name="contactEmail" />
                  </div>

                  <!-- Contact Phone -->
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Contact Phone</label>
                    <input
                      type="text"
                      class="form-control rounded-3"
                      [(ngModel)]="formContactPhone"
                      name="contactPhone"
                      placeholder="+91 98765 43210" />
                  </div>
                </div>

                <button
                  type="submit"
                  class="btn btn-gold w-100 rounded-pill py-2-5 fw-semibold d-flex align-items-center justify-content-center gap-2"
                  [disabled]="isSubmitting()">
                  @if (isSubmitting()) {
                    <span class="spinner-border spinner-border-sm" role="status"></span>
                    <span>Submitting to Admin Desk...</span>
                  } @else {
                    <span>Submit Query to Admin Procurement Desk</span>
                    <span>➔</span>
                  }
                </button>
              </form>
            }
          }

          <!-- TAB 2: QUERY HISTORY -->
          @if (activeTab === 'HISTORY') {
            @if (isLoadingHistory()) {
              <div class="p-4">
                @for (i of [1,2,3]; track i) {
                  <div class="vb-skeleton mb-2" style="height: 52px;"></div>
                }
              </div>
            } @else if (myQueries().length === 0) {
              <div class="vb-empty-state">
                <div class="vb-empty-icon">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
                </div>
                <h5 class="fw-semibold text-navy mb-1">No procurement queries submitted yet</h5>
                <p class="text-slate small mb-3">When you submit vendor diligence or pricing RFPs, track their status and admin updates here.</p>
                <button type="button" class="btn btn-gold btn-sm" (click)="activeTab = 'SUBMIT'">
                  Submit Your First Query
                </button>
              </div>
            } @else {
              <div class="table-responsive">
                <table class="table vb-table table-hover align-middle mb-0">
                  <thead>
                    <tr>
                      <th class="ps-3">Ref ID</th>
                      <th>Category</th>
                      <th>Subject &amp; Details</th>
                      <th>Target</th>
                      <th>Status</th>
                      <th>Date (IST)</th>
                      <th class="text-end pe-3">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    @for (q of myQueries(); track q.id) {
                      <tr>
                        <td class="ps-3">
                          <span class="badge bg-subtle text-navy border fw-semibold font-mono">{{ q.referenceId }}</span>
                        </td>
                        <td>
                          <span class="small fw-semibold text-slate">{{ formatCategory(q.category) }}</span>
                        </td>
                        <td>
                          <div class="fw-semibold text-navy small mb-0">{{ q.subject }}</div>
                          <p class="text-slate small mb-0 text-truncate" style="max-width: 320px;">
                            {{ q.description }}
                          </p>
                          @if (q.adminResponse) {
                            <div class="mt-1 small text-success d-flex align-items-center gap-1">
                              <span>Admin Note:</span>
                              <span class="text-truncate" style="max-width: 280px;">"{{ q.adminResponse }}"</span>
                            </div>
                          }
                        </td>
                        <td>
                          @if (q.startupName) {
                            <div class="small fw-semibold text-navy">{{ q.startupName }}</div>
                          }
                          @if (q.productName) {
                            <div class="small text-gold">{{ q.productName }}</div>
                          }
                          @if (!q.startupName && !q.productName) {
                            <span class="text-muted small">Platform-wide</span>
                          }
                        </td>
                        <td>
                          <span class="badge rounded-pill small px-3 py-1" [ngClass]="getStatusBadgeClass(q.status)">
                            {{ formatStatus(q.status) }}
                          </span>
                        </td>
                        <td class="text-slate small font-mono">
                          {{ q.createdAt | istDate:'date' }}
                        </td>
                        <td class="text-end pe-3">
                          <button type="button" class="btn btn-outline-navy btn-sm" (click)="openDetailModal(q)">
                            View Full Details
                          </button>
                        </td>
                      </tr>
                    }
                  </tbody>
                </table>
              </div>
            }
          }

          @if (activeTab === 'TICKETS') {
            <app-support-tickets-panel title="Customer Help &amp; Support Tickets" defaultCategory="ACCOUNT_LOGIN"></app-support-tickets-panel>
          }

        </div>
      </div>

      <!-- Enterprise Buyer FAQ (Maintained) -->
      <div class="vb-surface p-4">
        <h5 class="fw-bold text-navy mb-3">Enterprise Buyer FAQ</h5>
        <div class="accordion accordion-flush bg-transparent" id="custFaq">
          <div class="accordion-item bg-transparent border-bottom py-2">
            <h6 class="accordion-header fw-semibold text-navy">Are products billed in Indian Rupees (INR)?</h6>
            <div class="accordion-body px-0 pt-1 pb-2 text-slate small">
              Yes, all product listings on VentureBridge default to INR (₹) and include standard GST tax invoices for enterprise accounting.
            </div>
          </div>
          <div class="accordion-item bg-transparent border-bottom py-2">
            <h6 class="accordion-header fw-semibold text-navy">How do I test a product before purchasing?</h6>
            <div class="accordion-body px-0 pt-1 pb-2 text-slate small">
              Use the "Book Demo" feature to schedule a 45-minute live walkthrough with the founder and technical team to explore sandbox environments.
            </div>
          </div>
        </div>
      </div>

      <!-- DETAIL MODAL -->
      @if (activeDetailQuery()) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.65); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content border-0 shadow-lg rounded-4 vb-dash-card">

              <div class="modal-header border-bottom px-4 pt-4 pb-3" style="border-color: var(--border-color) !important;">
                <div class="d-flex align-items-center gap-2">
                  <span class="badge bg-gold text-navy fw-bold px-3 py-1">{{ activeDetailQuery()?.referenceId }}</span>
                  <h5 class="modal-title fw-bold text-navy mb-0">{{ activeDetailQuery()?.subject }}</h5>
                </div>
                <button type="button" class="btn-close" (click)="activeDetailQuery.set(null)"></button>
              </div>

              <div class="modal-body p-4">
                <!-- Status Banner -->
                <div class="p-3 rounded-3 mb-4 d-flex justify-content-between align-items-center"
                  [class.bg-warning-subtle]="activeDetailQuery()?.status === 'SUBMITTED' || activeDetailQuery()?.status === 'UNDER_REVIEW'"
                  [class.bg-info-subtle]="activeDetailQuery()?.status === 'IN_PROGRESS' || activeDetailQuery()?.status === 'NEEDS_INFORMATION'"
                  [class.bg-success-subtle]="activeDetailQuery()?.status === 'RESOLVED' || activeDetailQuery()?.status === 'CLOSED'"
                  [class.bg-danger-subtle]="activeDetailQuery()?.status === 'REJECTED'">
                  <div>
                    <span class="small text-muted">Current Desk Status:</span>
                    <h6 class="fw-bold text-navy mb-0">{{ formatStatus(activeDetailQuery()?.status || '') }}</h6>
                  </div>
                  <span class="badge rounded-pill px-3 py-1 small" [ngClass]="getStatusBadgeClass(activeDetailQuery()?.status || '')">
                    {{ activeDetailQuery()?.status }}
                  </span>
                </div>

                <!-- Admin Response Card (If provided) -->
                @if (activeDetailQuery()?.adminResponse) {
                  <div class="p-3 bg-light rounded-3 border-start border-4 border-success mb-4">
                    <h6 class="fw-bold text-success mb-1">SuperAdmin Response / Resolution:</h6>
                    <p class="small text-navy mb-0" style="white-space: pre-wrap;">{{ activeDetailQuery()?.adminResponse }}</p>
                  </div>
                }

                <div class="row g-3 mb-3">
                  <div class="col-sm-6">
                    <div class="small text-muted">Category:</div>
                    <div class="fw-semibold text-navy">{{ formatCategory(activeDetailQuery()?.category || '') }}</div>
                  </div>
                  <div class="col-sm-6">
                    <div class="small text-muted">Submitted Date:</div>
                    <div class="fw-semibold text-navy">{{ activeDetailQuery()?.createdAt | istDate:'datetime' }}</div>
                  </div>
                </div>

                <div class="row g-3 mb-3">
                  <div class="col-sm-6">
                    <div class="small text-muted">Target Vendor / Startup:</div>
                    <div class="fw-semibold text-navy">{{ activeDetailQuery()?.startupName || 'Platform General' }}</div>
                  </div>
                  <div class="col-sm-6">
                    <div class="small text-muted">Target Solution / Product:</div>
                    <div class="fw-semibold text-navy">{{ activeDetailQuery()?.productName || 'None' }}</div>
                  </div>
                </div>

                <div class="row g-3 mb-3">
                  <div class="col-sm-4">
                    <div class="small text-muted">Budget:</div>
                    <div class="fw-semibold text-navy">
                      {{ activeDetailQuery()?.budgetInr ? (activeDetailQuery()?.budgetInr! | inrCurrency) : 'Not specified' }}
                    </div>
                  </div>
                  <div class="col-sm-4">
                    <div class="small text-muted">Quantity / Seats:</div>
                    <div class="fw-semibold text-navy">{{ activeDetailQuery()?.quantity || 'Not specified' }}</div>
                  </div>
                  <div class="col-sm-4">
                    <div class="small text-muted">Timeline:</div>
                    <div class="fw-semibold text-navy">{{ activeDetailQuery()?.timeline || 'Not specified' }}</div>
                  </div>
                </div>

                <div class="mb-3">
                  <div class="small text-muted">Requirement Description:</div>
                  <div class="p-3 bg-light rounded-3 small text-navy mt-1" style="white-space: pre-wrap;">
                    {{ activeDetailQuery()?.description }}
                  </div>
                </div>

                <div class="d-flex justify-content-end pt-2">
                  <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="activeDetailQuery.set(null)">
                    Close Details
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      }

    </div>
  `,
  styles: [`
    .nav-tabs .nav-link {
      color: var(--color-text-secondary);
      border: none;
      border-bottom: 2px solid transparent;
      background: transparent;
      &:hover {
        color: var(--color-gold);
      }
      &.active {
        color: var(--color-gold) !important;
        border-bottom: 2px solid var(--color-gold) !important;
        background: transparent !important;
      }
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
export class CustomerSupportComponent implements OnInit {
  private procurementService = inject(ProcurementService);
  private startupService = inject(StartupService);
  private productService = inject(ProductService);
  private authService = inject(AuthService);

  activeTab: 'SUBMIT' | 'HISTORY' | 'TICKETS' = 'SUBMIT';

  // Form State
  formSubject = '';
  formCategory = 'VENDOR_DILIGENCE';
  formStartupId: number | null = null;
  formProductId: number | null = null;
  formDescription = '';
  formQuantity: number | null = null;
  formBudgetInr: number | null = null;
  formTimeline = '';
  formContactEmail = '';
  formContactPhone = '';

  isSubmitting = signal(false);
  submittedSuccess = signal(false);
  lastSubmittedRefId = signal('');
  submissionError = signal<string | null>(null);

  // History State
  myQueries = signal<ProcurementQueryItem[]>([]);
  isLoadingHistory = signal(false);
  activeDetailQuery = signal<ProcurementQueryItem | null>(null);

  // Metadata
  availableStartups = signal<Startup[]>([]);
  availableProducts = signal<Product[]>([]);

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (user) {
      this.formContactEmail = user.email || '';
    }

    this.loadMetadata();
    this.loadHistory();
  }

  loadMetadata(): void {
    this.startupService.getPublicStartups().subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          this.availableStartups.set(res.data.content || res.data);
        }
      }
    });

    this.productService.getPublicProducts().subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          this.availableProducts.set(res.data.content || res.data);
        }
      }
    });
  }

  loadHistory(): void {
    this.isLoadingHistory.set(true);
    this.procurementService.getMyQueries().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.myQueries.set(res.data);
        }
        this.isLoadingHistory.set(false);
      },
      error: () => this.isLoadingHistory.set(false)
    });
  }

  setCategory(cat: string): void {
    this.formCategory = cat;
    this.activeTab = 'SUBMIT';
  }

  submitAttempted = false;

  submitQuery(form?: any): void {
    this.submitAttempted = true;
    if (!this.formSubject.trim() || !this.formDescription.trim() || form?.invalid) {
      this.submissionError.set('Please complete all required fields.');
      return;
    }

    this.isSubmitting.set(true);
    this.submissionError.set(null);

    this.procurementService.submitQuery({
      subject: this.formSubject.trim(),
      category: this.formCategory,
      startupId: this.formStartupId ? Number(this.formStartupId) : undefined,
      productId: this.formProductId ? Number(this.formProductId) : undefined,
      description: this.formDescription.trim(),
      quantity: this.formQuantity ? Number(this.formQuantity) : undefined,
      budgetInr: this.formBudgetInr ? Number(this.formBudgetInr) : undefined,
      timeline: this.formTimeline.trim() || undefined,
      contactEmail: this.formContactEmail.trim() || undefined,
      contactPhone: this.formContactPhone.trim() || undefined
    }).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        if (res.success && res.data) {
          this.lastSubmittedRefId.set(res.data.referenceId);
          this.submittedSuccess.set(true);
          this.loadHistory();
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.submissionError.set(err.error?.message || 'Failed to submit procurement query. Please verify fields and try again.');
      }
    });
  }

  resetForm(): void {
    this.formSubject = '';
    this.formDescription = '';
    this.formQuantity = null;
    this.formBudgetInr = null;
    this.formTimeline = '';
    this.formStartupId = null;
    this.formProductId = null;
    this.submittedSuccess.set(false);
    this.submissionError.set(null);
    this.submitAttempted = false;
  }

  openDetailModal(q: ProcurementQueryItem): void {
    this.activeDetailQuery.set(q);
  }

  formatCategory(cat: string): string {
    switch (cat) {
      case 'VENDOR_DILIGENCE': return 'Vendor Due Diligence';
      case 'CUSTOM_PRICING': return 'Custom Pricing / RFP';
      case 'DEMO_COORDINATION': return 'Demo Coordination';
      case 'RFP_MEDIATION': return 'RFP Mediation';
      case 'CONTRACT_SLA': return 'Contract & SLA';
      default: return cat ? cat.replace(/_/g, ' ') : 'General Support';
    }
  }

  formatStatus(status: string): string {
    switch (status) {
      case 'SUBMITTED': return 'Submitted';
      case 'UNDER_REVIEW': return 'Under Review';
      case 'NEEDS_INFORMATION': return 'Needs Information';
      case 'IN_PROGRESS': return 'In Progress';
      case 'RESOLVED': return 'Resolved';
      case 'REJECTED': return 'Rejected';
      case 'CLOSED': return 'Closed';
      default: return status || 'Submitted';
    }
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'RESOLVED':
      case 'CLOSED':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'UNDER_REVIEW':
      case 'IN_PROGRESS':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      case 'NEEDS_INFORMATION':
        return 'bg-info-subtle text-info-emphasis border border-info-subtle';
      case 'REJECTED':
        return 'bg-danger-subtle text-danger border border-danger-subtle';
      default:
        return 'bg-light text-navy border';
    }
  }
}
