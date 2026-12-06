import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { StartupService } from '../../../core/services/startup.service';
import {
  CustomerEnquiry,
  ProcurementRfp,
  Product
} from '../../../core/models/product.models';
import { Startup } from '../../../core/models/startup.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

type EnquiryTab = 'enquiries' | 'rfps';

@Component({
  selector: 'app-customer-enquiries',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, IstDatePipe, InrCurrencyPipe],
  template: `
    <div class="customer-enquiries-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Procurement Workspace</span>
          <h1 class="vb-page-title">My Product Enquiries &amp; RFPs</h1>
          <p class="vb-page-subtitle">
            Manage product questions sent to startup vendors and structured Request for Proposals (RFPs)
          </p>
        </div>
        <div class="d-flex flex-wrap gap-2">
          <button
            type="button"
            class="btn btn-outline-navy btn-sm"
            (click)="openNewEnquiryModal()">
            + New Product Enquiry
          </button>
          <button
            type="button"
            class="btn btn-gold btn-sm"
            (click)="openCreateRfpModal()">
            + Create RFP
          </button>
        </div>
      </div>

      <!-- Tab Switcher -->
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
        <div class="vb-segmented" role="group" aria-label="Enquiries and RFPs tabs">
          <button
            type="button"
            [class.active]="activeTab() === 'enquiries'"
            (click)="activeTab.set('enquiries')">
            My Product Enquiries ({{ enquiries().length }})
          </button>
          <button
            type="button"
            [class.active]="activeTab() === 'rfps'"
            (click)="activeTab.set('rfps')">
            My RFPs ({{ rfps().length }})
          </button>
        </div>

        <button
          type="button"
          class="btn btn-outline-secondary btn-sm rounded-pill px-3"
          (click)="loadAll()">
          Refresh
        </button>
      </div>

      @if (feedbackMessage()) {
        <div
          class="alert border-0 rounded-3 small py-2 px-3 mb-4 d-flex justify-content-between align-items-center"
          [ngClass]="feedbackType() === 'success' ? 'alert-success' : 'alert-danger'">
          <span>{{ feedbackMessage() }}</span>
          <button type="button" class="btn-close btn-sm" (click)="feedbackMessage.set(null)"></button>
        </div>
      }

      <!-- TAB 1: MY PRODUCT ENQUIRIES -->
      @if (activeTab() === 'enquiries') {
        <div class="vb-surface overflow-hidden">
          @if (isLoadingEnquiries()) {
            <div class="p-4">
              @for (i of [1,2,3]; track i) {
                <div class="vb-skeleton mb-2" style="height: 56px;"></div>
              }
            </div>
          } @else if (enquiriesError()) {
            <div class="p-4 text-center">
              <p class="text-danger small mb-2">{{ enquiriesError() }}</p>
              <button type="button" class="btn btn-outline-navy btn-sm rounded-pill px-3" (click)="loadEnquiries()">Retry</button>
            </div>
          } @else if (enquiries().length === 0) {
            <div class="vb-empty-state">
              <div class="vb-empty-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
              </div>
              <h5 class="fw-semibold text-navy mb-1">No product enquiries sent yet</h5>
              <p class="text-slate small mb-3">
                Submit a product or vendor enquiry directly from here or from the enterprise marketplace.
              </p>
              <div class="d-inline-flex gap-2">
                <button type="button" class="btn btn-gold btn-sm rounded-pill px-4" (click)="openNewEnquiryModal()">
                  Send Enquiry
                </button>
                <a routerLink="/customer/products" class="btn btn-outline-navy btn-sm rounded-pill px-4">
                  Browse Products
                </a>
              </div>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table vb-table align-middle mb-0">
                <thead>
                  <tr>
                    <th class="ps-4">Vendor / Startup &amp; Product</th>
                    <th>Subject &amp; Enquiry Details</th>
                    <th>Status</th>
                    <th>Submitted</th>
                    <th class="text-end pe-4">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (enq of enquiries(); track enq.id) {
                    <tr>
                      <td class="ps-4">
                        <div class="fw-semibold text-navy">{{ enq.startupName }}</div>
                        @if (enq.productName) {
                          <div class="small text-gold fw-medium">{{ enq.productName }}</div>
                        } @else {
                          <div class="small text-slate">General Vendor Enquiry</div>
                        }
                      </td>
                      <td>
                        @if (enq.subject) {
                          <div class="fw-semibold text-navy small mb-1">{{ enq.subject }}</div>
                        }
                        <p class="text-slate small mb-0 text-truncate" style="max-width: 380px;" [title]="enq.message">
                          {{ enq.message }}
                        </p>
                      </td>
                      <td>
                        <span class="badge rounded-pill small px-3 py-1" [ngClass]="getEnquiryStatusBadge(enq.status)">
                          {{ enq.status || 'NEW' }}
                        </span>
                      </td>
                      <td class="text-slate small font-mono">
                        {{ enq.createdAt | istDate:'date' }}
                      </td>
                      <td class="text-end pe-4">
                        <div class="d-inline-flex gap-2">
                          <button
                            type="button"
                            class="btn btn-outline-secondary btn-sm rounded-pill px-3"
                            (click)="viewEnquiryDetail(enq.id)">
                            View
                          </button>
                          <a
                            routerLink="/customer/demos"
                            [queryParams]="{
                              startupId: enq.startupId || undefined,
                              productId: enq.productId || undefined,
                              startupName: enq.startupName,
                              schedule: '1'
                            }"
                            class="btn btn-outline-navy btn-sm rounded-pill px-3 text-decoration-none">
                            Book Demo
                          </a>
                        </div>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      } @else {
        <!-- TAB 2: MY RFPs (PROCUREMENT QUERIES) -->
        <div class="vb-surface overflow-hidden">
          @if (isLoadingRfps()) {
            <div class="p-4">
              @for (i of [1,2,3]; track i) {
                <div class="vb-skeleton mb-2" style="height: 56px;"></div>
              }
            </div>
          } @else if (rfpsError()) {
            <div class="p-4 text-center">
              <p class="text-danger small mb-2">{{ rfpsError() }}</p>
              <button type="button" class="btn btn-outline-navy btn-sm rounded-pill px-3" (click)="loadRfps()">Retry</button>
            </div>
          } @else if (rfps().length === 0) {
            <div class="vb-empty-state">
              <div class="vb-empty-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline><line x1="16" y1="13" x2="8" y2="13"></line><line x1="16" y1="17" x2="8" y2="17"></line></svg>
              </div>
              <h5 class="fw-semibold text-navy mb-1">No RFPs created yet</h5>
              <p class="text-slate small mb-3" style="max-width: 440px; margin: 0 auto;">
                Publish a structured Request for Proposal with INR budget expectations, scope, and delivery timeline.
              </p>
              <button type="button" class="btn btn-gold btn-sm rounded-pill px-4" (click)="openCreateRfpModal()">
                + Create First RFP
              </button>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table vb-table align-middle mb-0">
                <thead>
                  <tr>
                    <th class="ps-4">Ref ID</th>
                    <th>RFP Title &amp; Scope</th>
                    <th>Category / Target</th>
                    <th>Budget (INR) &amp; Timeline</th>
                    <th>Status</th>
                    <th>Submitted</th>
                    <th class="text-end pe-4">Details</th>
                  </tr>
                </thead>
                <tbody>
                  @for (rfp of rfps(); track rfp.id) {
                    <tr>
                      <td class="ps-4 font-mono small fw-semibold text-navy">{{ rfp.referenceId }}</td>
                      <td>
                        <div class="fw-semibold text-navy">{{ rfp.subject }}</div>
                        <p class="text-slate small mb-0 text-truncate" style="max-width: 300px;" [title]="rfp.description">
                          {{ rfp.description }}
                        </p>
                      </td>
                      <td>
                        <div class="small fw-medium text-navy">{{ rfp.category || 'PROCUREMENT' }}</div>
                        @if (rfp.startupName || rfp.productName) {
                          <small class="text-gold">{{ rfp.startupName }}{{ rfp.productName ? ' • ' + rfp.productName : '' }}</small>
                        } @else {
                          <small class="text-slate">Open Ecosystem RFP</small>
                        }
                      </td>
                      <td>
                        <div class="small fw-semibold text-navy font-mono">
                          @if (rfp.budgetInr) {
                            {{ rfp.budgetInr | inrCurrency }}
                          } @else {
                            Flexible
                          }
                        </div>
                        <small class="text-slate">{{ rfp.timeline || 'Standard' }}</small>
                      </td>
                      <td>
                        <span class="badge rounded-pill small px-3 py-1" [ngClass]="getRfpStatusBadge(rfp.status)">
                          {{ rfp.status }}
                        </span>
                      </td>
                      <td class="text-slate small font-mono">{{ rfp.createdAt | istDate:'date' }}</td>
                      <td class="text-end pe-4">
                        <button
                          type="button"
                          class="btn btn-outline-navy btn-sm rounded-pill px-3"
                          (click)="viewRfpDetail(rfp.id)">
                          View RFP
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </div>
      }

      <!-- NEW PRODUCT ENQUIRY MODAL -->
      @if (showNewEnquiryModal()) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.65); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content border-0 shadow-lg rounded-4 vb-dash-card">
              <div class="modal-header border-bottom px-4 pt-4 pb-3" style="border-color: var(--border-color) !important;">
                <h5 class="modal-title fw-bold text-navy">Send New Product / Vendor Enquiry</h5>
                <button type="button" class="btn-close" (click)="showNewEnquiryModal.set(false)"></button>
              </div>
              <div class="modal-body p-4">
                @if (modalError()) {
                  <div class="alert alert-danger small rounded-3 py-2 px-3 mb-3">{{ modalError() }}</div>
                }

                <div class="row g-3 mb-3">
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Startup / Vendor <span class="text-danger">*</span></label>
                    <select class="form-select rounded-3" [(ngModel)]="newEnqStartupId" (ngModelChange)="onNewEnquiryStartupChange()">
                      <option [ngValue]="null">-- Select Active Startup --</option>
                      @for (st of eligibleStartups(); track st.id) {
                        <option [ngValue]="st.id">{{ st.name }}</option>
                      }
                    </select>
                  </div>
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Product (Optional)</label>
                    <select class="form-select rounded-3" [(ngModel)]="newEnqProductId">
                      <option [ngValue]="null">-- General Vendor Enquiry --</option>
                      @for (p of filteredProductsForEnquiry(); track p.id) {
                        <option [ngValue]="p.id">{{ p.name }}</option>
                      }
                    </select>
                  </div>
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Subject / Title <span class="text-danger">*</span></label>
                  <input
                    type="text"
                    class="form-control rounded-3"
                    [(ngModel)]="newEnqSubject"
                    placeholder="e.g. Custom API throughput & enterprise onboarding timelines" />
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Enquiry Details <span class="text-danger">*</span></label>
                  <textarea
                    rows="4"
                    class="form-control rounded-3"
                    [(ngModel)]="newEnqMessage"
                    placeholder="Describe your procurement scope, seat count, security requirements, or questions for the founder..."></textarea>
                </div>
              </div>
              <div class="modal-footer border-top px-4 py-3" style="border-color: var(--border-color) !important;">
                <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="showNewEnquiryModal.set(false)">
                  Cancel
                </button>
                <button
                  type="button"
                  class="btn btn-gold rounded-pill px-4 fw-semibold"
                  [disabled]="(!newEnqStartupId && !newEnqProductId) || !newEnqMessage.trim() || isSubmitting()"
                  (click)="submitNewEnquiry()">
                  {{ isSubmitting() ? 'Submitting...' : 'Submit Enquiry' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- CREATE RFP MODAL -->
      @if (showCreateRfpModal()) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.65); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content border-0 shadow-lg rounded-4 vb-dash-card">
              <div class="modal-header border-bottom px-4 pt-4 pb-3" style="border-color: var(--border-color) !important;">
                <div>
                  <h5 class="modal-title fw-bold text-navy mb-0">Create Request for Proposal (RFP)</h5>
                  <small class="text-slate">Structured procurement specification routed cleanly via VentureBridge</small>
                </div>
                <button type="button" class="btn-close" (click)="showCreateRfpModal.set(false)"></button>
              </div>
              <div class="modal-body p-4">
                @if (modalError()) {
                  <div class="alert alert-danger small rounded-3 py-2 px-3 mb-3">{{ modalError() }}</div>
                }

                <div class="row g-3 mb-3">
                  <div class="col-md-8">
                    <label class="form-label small fw-semibold text-navy">RFP Title <span class="text-danger">*</span></label>
                    <input
                      type="text"
                      class="form-control rounded-3"
                      [(ngModel)]="rfpSubject"
                      placeholder="e.g. Multi-region UPI & compliance automation suite for 250 branches" />
                  </div>
                  <div class="col-md-4">
                    <label class="form-label small fw-semibold text-navy">Category <span class="text-danger">*</span></label>
                    <select class="form-select rounded-3" [(ngModel)]="rfpCategory">
                      <option value="ENTERPRISE_SAAS">Enterprise SaaS</option>
                      <option value="FINTECH_INFRA">FinTech &amp; Payments</option>
                      <option value="AI_ANALYTICS">AI &amp; Data Analytics</option>
                      <option value="CYBERSECURITY">Cybersecurity &amp; Compliance</option>
                      <option value="CUSTOM_INTEGRATION">Custom Integration / SLA</option>
                    </select>
                  </div>
                </div>

                <div class="row g-3 mb-3">
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Target Startup Vendor (Optional)</label>
                    <select class="form-select rounded-3" [(ngModel)]="rfpStartupId" (ngModelChange)="rfpProductId = null">
                      <option [ngValue]="null">-- Open to Qualified Vendors --</option>
                      @for (st of eligibleStartups(); track st.id) {
                        <option [ngValue]="st.id">{{ st.name }}</option>
                      }
                    </select>
                  </div>
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Linked Product (Optional)</label>
                    <select class="form-select rounded-3" [(ngModel)]="rfpProductId">
                      <option [ngValue]="null">-- General Solution RFP --</option>
                      @for (p of filteredProductsForRfp(); track p.id) {
                        <option [ngValue]="p.id">{{ p.name }}</option>
                      }
                    </select>
                  </div>
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Detailed Requirements &amp; Acceptance Criteria <span class="text-danger">*</span></label>
                  <textarea
                    rows="4"
                    class="form-control rounded-3"
                    [(ngModel)]="rfpDescription"
                    placeholder="Outline functional scope, integrations, compliance needs (DPDP / RBI / ISO), and evaluation metrics..."></textarea>
                </div>

                <div class="row g-3 mb-2">
                  <div class="col-md-4">
                    <label class="form-label small fw-semibold text-navy">Expected Seats / Quantity</label>
                    <input
                      type="text"
                      class="form-control rounded-3"
                      [(ngModel)]="rfpQuantity"
                      placeholder="e.g. 150 enterprise seats" />
                  </div>
                  <div class="col-md-4">
                    <label class="form-label small fw-semibold text-navy">Estimated Budget (INR ₹)</label>
                    <input
                      type="number"
                      min="0"
                      class="form-control rounded-3"
                      [(ngModel)]="rfpBudgetInr"
                      placeholder="e.g. 500000" />
                  </div>
                  <div class="col-md-4">
                    <label class="form-label small fw-semibold text-navy">Delivery Timeline</label>
                    <input
                      type="text"
                      class="form-control rounded-3"
                      [(ngModel)]="rfpTimeline"
                      placeholder="e.g. Within 45 days / Q2 FY26" />
                  </div>
                </div>
              </div>
              <div class="modal-footer border-top px-4 py-3" style="border-color: var(--border-color) !important;">
                <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="showCreateRfpModal.set(false)">
                  Cancel
                </button>
                <button
                  type="button"
                  class="btn btn-gold rounded-pill px-4 fw-semibold"
                  [disabled]="!rfpSubject.trim() || !rfpDescription.trim() || isSubmitting()"
                  (click)="submitNewRfp()">
                  {{ isSubmitting() ? 'Publishing RFP...' : 'Submit RFP' }}
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- ENQUIRY DETAIL MODAL -->
      @if (selectedEnquiry(); as enq) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.65); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg rounded-4 vb-dash-card">
              <div class="modal-header border-bottom px-4 pt-4 pb-3" style="border-color: var(--border-color) !important;">
                <div>
                  <span class="badge rounded-pill mb-1" [ngClass]="getEnquiryStatusBadge(enq.status)">{{ enq.status || 'NEW' }}</span>
                  <h5 class="modal-title fw-bold text-navy mb-0">{{ enq.subject || enq.productName || 'Product Enquiry' }}</h5>
                </div>
                <button type="button" class="btn-close" (click)="selectedEnquiry.set(null)"></button>
              </div>
              <div class="modal-body p-4 small">
                <div class="p-3 rounded-3 vb-subtle-card border mb-3">
                  <div class="d-flex justify-content-between mb-1">
                    <span class="text-slate">Startup / Vendor</span>
                    <strong class="text-navy">{{ enq.startupName }}</strong>
                  </div>
                  @if (enq.productName) {
                    <div class="d-flex justify-content-between mb-1">
                      <span class="text-slate">Product</span>
                      <strong class="text-gold">{{ enq.productName }}</strong>
                    </div>
                  }
                  <div class="d-flex justify-content-between">
                    <span class="text-slate">Submitted On</span>
                    <strong class="font-mono text-navy">{{ enq.createdAt | istDate:'datetime' }}</strong>
                  </div>
                </div>

                <div class="mb-3">
                  <div class="fw-semibold text-navy mb-1">Your Enquiry Message</div>
                  <p class="text-slate mb-0 p-3 rounded-3 vb-subtle-card border" style="white-space: pre-wrap;">{{ enq.message }}</p>
                </div>

                @if (enq.response) {
                  <div>
                    <div class="fw-semibold text-success mb-1">Vendor Response</div>
                    <p class="text-navy mb-0 p-3 rounded-3 border border-success-subtle bg-success-subtle" style="white-space: pre-wrap;">{{ enq.response }}</p>
                  </div>
                }
              </div>
              <div class="modal-footer border-top px-4 py-3" style="border-color: var(--border-color) !important;">
                <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="selectedEnquiry.set(null)">
                  Close
                </button>
                <a
                  routerLink="/customer/demos"
                  [queryParams]="{
                    startupId: enq.startupId || undefined,
                    productId: enq.productId || undefined,
                    startupName: enq.startupName,
                    schedule: '1'
                  }"
                  class="btn btn-gold rounded-pill px-4 text-decoration-none"
                  (click)="selectedEnquiry.set(null)">
                  Book Demo with Vendor
                </a>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- RFP DETAIL MODAL -->
      @if (selectedRfp(); as rfp) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.65); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content border-0 shadow-lg rounded-4 vb-dash-card">
              <div class="modal-header border-bottom px-4 pt-4 pb-3" style="border-color: var(--border-color) !important;">
                <div>
                  <span class="font-mono small text-gold fw-semibold">{{ rfp.referenceId }}</span>
                  <h5 class="modal-title fw-bold text-navy mb-0">{{ rfp.subject }}</h5>
                </div>
                <button type="button" class="btn-close" (click)="selectedRfp.set(null)"></button>
              </div>
              <div class="modal-body p-4 small">
                <div class="row g-3 p-3 rounded-3 vb-subtle-card border mb-3">
                  <div class="col-sm-6">
                    <span class="text-slate d-block">Status</span>
                    <span class="badge rounded-pill mt-1" [ngClass]="getRfpStatusBadge(rfp.status)">{{ rfp.status }}</span>
                  </div>
                  <div class="col-sm-6">
                    <span class="text-slate d-block">Category</span>
                    <strong class="text-navy">{{ rfp.category }}</strong>
                  </div>
                  <div class="col-sm-6">
                    <span class="text-slate d-block">Budget (INR)</span>
                    <strong class="font-mono text-navy">{{ rfp.budgetInr ? (rfp.budgetInr | inrCurrency) : 'Flexible' }}</strong>
                  </div>
                  <div class="col-sm-6">
                    <span class="text-slate d-block">Timeline &amp; Quantity</span>
                    <strong class="text-navy">{{ rfp.timeline || 'Standard' }}{{ rfp.quantity ? ' • ' + rfp.quantity : '' }}</strong>
                  </div>
                  @if (rfp.startupName || rfp.productName) {
                    <div class="col-12">
                      <span class="text-slate d-block">Target Vendor / Offering</span>
                      <strong class="text-gold">{{ rfp.startupName }}{{ rfp.productName ? ' — ' + rfp.productName : '' }}</strong>
                    </div>
                  }
                </div>

                <div class="mb-3">
                  <div class="fw-semibold text-navy mb-1">Detailed Requirements</div>
                  <p class="text-slate mb-0 p-3 rounded-3 vb-subtle-card border" style="white-space: pre-wrap;">{{ rfp.description }}</p>
                </div>

                <div>
                  <div class="fw-semibold text-navy mb-1">Procurement Desk Update</div>
                  @if (rfp.adminResponse) {
                    <p class="text-navy mb-0 p-3 rounded-3 border border-success-subtle bg-success-subtle" style="white-space: pre-wrap;">{{ rfp.adminResponse }}</p>
                  } @else {
                    <p class="text-slate mb-0 p-3 rounded-3 vb-subtle-card border">
                      Awaiting procurement desk review or vendor proposal matching. Submitted on {{ rfp.createdAt | istDate:'datetime' }}.
                    </p>
                  }
                </div>
              </div>
              <div class="modal-footer border-top px-4 py-3" style="border-color: var(--border-color) !important;">
                <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="selectedRfp.set(null)">
                  Close
                </button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class CustomerEnquiriesComponent implements OnInit {
  private productService = inject(ProductService);
  private startupService = inject(StartupService);

  activeTab = signal<EnquiryTab>('enquiries');

  enquiries = signal<CustomerEnquiry[]>([]);
  rfps = signal<ProcurementRfp[]>([]);
  startups = signal<Startup[]>([]);
  products = signal<Product[]>([]);

  isLoadingEnquiries = signal(true);
  isLoadingRfps = signal(true);
  isSubmitting = signal(false);

  enquiriesError = signal<string | null>(null);
  rfpsError = signal<string | null>(null);
  feedbackMessage = signal<string | null>(null);
  feedbackType = signal<'success' | 'error'>('success');
  modalError = signal<string | null>(null);

  selectedEnquiry = signal<CustomerEnquiry | null>(null);
  selectedRfp = signal<ProcurementRfp | null>(null);

  showNewEnquiryModal = signal(false);
  newEnqStartupId: number | null = null;
  newEnqProductId: number | null = null;
  newEnqSubject = '';
  newEnqMessage = '';

  showCreateRfpModal = signal(false);
  rfpSubject = '';
  rfpCategory = 'ENTERPRISE_SAAS';
  rfpStartupId: number | null = null;
  rfpProductId: number | null = null;
  rfpDescription = '';
  rfpQuantity = '';
  rfpBudgetInr: number | null = null;
  rfpTimeline = '';

  eligibleStartups = computed(() =>
    this.startups().filter(s => s.status !== 'INACTIVE')
  );

  filteredProductsForEnquiry = computed(() => {
    if (!this.newEnqStartupId) return this.products();
    return this.products().filter(p => p.startupId === Number(this.newEnqStartupId));
  });

  filteredProductsForRfp = computed(() => {
    if (!this.rfpStartupId) return this.products();
    return this.products().filter(p => p.startupId === Number(this.rfpStartupId));
  });

  ngOnInit(): void {
    this.loadAll();
    this.loadCatalogMetadata();
  }

  loadAll(): void {
    this.loadEnquiries();
    this.loadRfps();
  }

  loadEnquiries(): void {
    this.isLoadingEnquiries.set(true);
    this.enquiriesError.set(null);
    this.productService.getCustomerEnquiries().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.enquiries.set(res.data);
        }
        this.isLoadingEnquiries.set(false);
      },
      error: (err) => {
        this.isLoadingEnquiries.set(false);
        this.enquiriesError.set(err?.error?.message || 'Unable to load your product enquiries.');
      }
    });
  }

  loadRfps(): void {
    this.isLoadingRfps.set(true);
    this.rfpsError.set(null);
    this.productService.getCustomerRfps().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.rfps.set(res.data);
        }
        this.isLoadingRfps.set(false);
      },
      error: (err) => {
        this.isLoadingRfps.set(false);
        this.rfpsError.set(err?.error?.message || 'Unable to load your RFPs.');
      }
    });
  }

  loadCatalogMetadata(): void {
    this.startupService.getPublicStartups().subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          this.startups.set(res.data.content || res.data);
        }
      }
    });
    this.productService.getPublicProducts().subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          this.products.set(res.data.content || res.data);
        }
      }
    });
  }

  openNewEnquiryModal(): void {
    this.modalError.set(null);
    this.newEnqStartupId = null;
    this.newEnqProductId = null;
    this.newEnqSubject = '';
    this.newEnqMessage = '';
    this.showNewEnquiryModal.set(true);
  }

  onNewEnquiryStartupChange(): void {
    this.newEnqProductId = null;
  }

  submitNewEnquiry(): void {
    if ((!this.newEnqStartupId && !this.newEnqProductId) || !this.newEnqMessage.trim()) {
      this.modalError.set('Please select a startup vendor and enter your enquiry message.');
      return;
    }
    this.isSubmitting.set(true);
    this.modalError.set(null);

    this.productService.submitCustomerEnquiry(
      this.newEnqProductId,
      this.newEnqMessage.trim(),
      this.newEnqStartupId,
      this.newEnqSubject.trim() || undefined
    ).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.showNewEnquiryModal.set(false);
        this.activeTab.set('enquiries');
        this.feedbackType.set('success');
        this.feedbackMessage.set('Product enquiry submitted and saved to your history.');
        this.loadEnquiries();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.modalError.set(err?.error?.message || 'Failed to submit enquiry.');
      }
    });
  }

  openCreateRfpModal(): void {
    this.modalError.set(null);
    this.rfpSubject = '';
    this.rfpCategory = 'ENTERPRISE_SAAS';
    this.rfpStartupId = null;
    this.rfpProductId = null;
    this.rfpDescription = '';
    this.rfpQuantity = '';
    this.rfpBudgetInr = null;
    this.rfpTimeline = '';
    this.showCreateRfpModal.set(true);
  }

  submitNewRfp(): void {
    if (!this.rfpSubject.trim() || !this.rfpDescription.trim()) {
      this.modalError.set('RFP title and detailed requirements are required.');
      return;
    }
    this.isSubmitting.set(true);
    this.modalError.set(null);

    this.productService.submitCustomerRfp({
      subject: this.rfpSubject.trim(),
      category: this.rfpCategory,
      startupId: this.rfpStartupId || undefined,
      productId: this.rfpProductId || undefined,
      description: this.rfpDescription.trim(),
      quantity: this.rfpQuantity.trim() || undefined,
      budgetInr: this.rfpBudgetInr || undefined,
      timeline: this.rfpTimeline.trim() || undefined
    }).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.showCreateRfpModal.set(false);
        this.activeTab.set('rfps');
        this.feedbackType.set('success');
        this.feedbackMessage.set(`RFP ${res.data?.referenceId || ''} published successfully.`);
        this.loadRfps();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.modalError.set(err?.error?.message || 'Failed to create RFP.');
      }
    });
  }

  viewEnquiryDetail(id: number): void {
    this.productService.getCustomerEnquiryDetail(id).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.selectedEnquiry.set(res.data);
        }
      },
      error: (err) => {
        this.feedbackType.set('error');
        this.feedbackMessage.set(err?.error?.message || 'Unable to load enquiry details.');
      }
    });
  }

  viewRfpDetail(id: number): void {
    this.productService.getCustomerRfpDetail(id).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.selectedRfp.set(res.data);
        }
      },
      error: (err) => {
        this.feedbackType.set('error');
        this.feedbackMessage.set(err?.error?.message || 'Unable to load RFP details.');
      }
    });
  }

  getEnquiryStatusBadge(status?: string | null): string {
    switch (status) {
      case 'REPLIED':
      case 'RESOLVED':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'IN_PROGRESS':
        return 'bg-info-subtle text-info-emphasis border border-info-subtle';
      default:
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
    }
  }

  getRfpStatusBadge(status?: string | null): string {
    switch (status) {
      case 'RESOLVED':
      case 'RESPONDED':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'UNDER_REVIEW':
      case 'MATCHED':
        return 'bg-info-subtle text-info-emphasis border border-info-subtle';
      case 'CLOSED':
        return 'bg-secondary-subtle text-secondary border border-secondary-subtle';
      default:
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
    }
  }
}
