import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AdminService, AdminReportItem } from '../../../core/services/admin.service';
import { ProcurementService } from '../../../core/services/procurement.service';
import {
  SupportService,
  SupportTicket,
  SUPPORT_CATEGORIES,
  SUPPORT_STATUSES
} from '../../../core/services/support.service';
import { ProcurementQueryItem } from '../../../core/models/procurement-query.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

type AdminTab = 'SUPPORT' | 'REPORTS' | 'PROCUREMENT';

@Component({
  selector: 'app-admin-reports',
  standalone: true,
  imports: [CommonModule, FormsModule, IstDatePipe, InrCurrencyPipe, StatusBadgeComponent],
  template: `
    <div class="admin-reports-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Governance &amp; Support Operations</span>
          <h1 class="vb-page-title">Reports, Complaints &amp; Procurement Desk</h1>
          <p class="vb-page-subtitle">
            Centralized desk for user support tickets (Founder, Investor, Customer), platform complaints, and enterprise procurement enquiries
          </p>
        </div>
        <div>
          <button type="button" class="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-1" (click)="refreshCurrentTab()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
            Refresh Queue
          </button>
        </div>
      </div>

      <!-- Top Navigation Tabs -->
      <div class="d-flex flex-wrap gap-2 mb-4 align-items-center justify-content-between">
        <div class="vb-segmented" role="tablist">
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeTab() === 'SUPPORT'"
            class="d-inline-flex align-items-center gap-2"
            [class.active]="activeTab() === 'SUPPORT'"
            (click)="activeTab.set('SUPPORT')">
            <span>Support Tickets</span>
            <span class="badge rounded-pill bg-gold text-navy font-mono" style="font-size: 0.7rem;">
              {{ openSupportCount() }}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeTab() === 'REPORTS'"
            class="d-inline-flex align-items-center gap-2"
            [class.active]="activeTab() === 'REPORTS'"
            (click)="activeTab.set('REPORTS')">
            <span>Complaints</span>
            <span class="badge rounded-pill bg-subtle text-navy border font-mono" style="font-size: 0.7rem;">
              {{ openReportsCount() }}
            </span>
          </button>

          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeTab() === 'PROCUREMENT'"
            class="d-inline-flex align-items-center gap-2"
            [class.active]="activeTab() === 'PROCUREMENT'"
            (click)="activeTab.set('PROCUREMENT')">
            <span>Procurement Enquiries</span>
            <span class="badge rounded-pill bg-subtle text-navy border font-mono" style="font-size: 0.7rem;">
              {{ pendingQueriesCount() }}
            </span>
          </button>
        </div>
      </div>

      <!-- ========================================== -->
      <!-- TAB 1: SUPPORT TICKETS                     -->
      <!-- ========================================== -->
      @if (activeTab() === 'SUPPORT') {
        <div class="vb-surface overflow-hidden">
          <div class="p-3 border-bottom d-flex flex-column flex-xl-row gap-3 justify-content-between align-items-xl-center">
            <div class="d-flex flex-wrap gap-2 align-items-center">
              <select class="form-select form-select-sm rounded-pill px-3" style="width: 175px;" [(ngModel)]="ticketStatusFilter" (change)="loadSupportTickets()">
                <option value="ALL">All Statuses</option>
                @for (st of supportStatuses; track st) {
                  <option [value]="st">{{ st.replace('_', ' ') }}</option>
                }
              </select>

              <select class="form-select form-select-sm rounded-pill px-3" style="width: 160px;" [(ngModel)]="ticketRoleFilter" (change)="loadSupportTickets()">
                <option value="ALL">All Roles</option>
                <option value="FOUNDER">Founder</option>
                <option value="INVESTOR">Investor</option>
                <option value="CUSTOMER">Customer</option>
              </select>

              <select class="form-select form-select-sm rounded-pill px-3" style="width: 205px;" [(ngModel)]="ticketCategoryFilter" (change)="loadSupportTickets()">
                <option value="ALL">All Categories</option>
                @for (cat of supportCategories; track cat.value) {
                  <option [value]="cat.value">{{ cat.label }}</option>
                }
              </select>
            </div>

            <div class="d-flex gap-2">
              <div class="input-group input-group-sm" style="max-width: 300px;">
                <span class="input-group-text bg-transparent border-end-0 text-muted">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                </span>
                <input
                  type="text"
                  class="form-control border-start-0"
                  placeholder="Search Ticket ID, user, subject..."
                  [(ngModel)]="ticketSearchQuery"
                  (keyup.enter)="loadSupportTickets()" />
              </div>
              <button type="button" class="btn btn-outline-navy btn-sm" (click)="loadSupportTickets()">
                Search
              </button>
            </div>
          </div>

          @if (isLoadingTickets()) {
            <div class="p-4">
              @for (i of [1,2,3]; track i) {
                <div class="vb-skeleton mb-2" style="height: 52px;"></div>
              }
            </div>
          } @else if (supportTickets().length === 0) {
            <div class="vb-empty-state">
              <div class="vb-empty-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path><polyline points="14 2 14 8 20 8"></polyline></svg>
              </div>
              <h5 class="fw-semibold text-navy mb-1">No support tickets found</h5>
              <p class="text-slate small mb-0">No user Help &amp; Support requests match your current filters.</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table vb-table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th class="ps-4">Ticket ID</th>
                    <th>Requester &amp; Role</th>
                    <th>Category</th>
                    <th>Subject &amp; Summary</th>
                    <th>Status</th>
                    <th>Created (IST)</th>
                    <th class="text-end pe-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  @for (t of supportTickets(); track t.id) {
                    <tr>
                      <td class="ps-4">
                        <span class="badge bg-gold text-navy fw-bold font-monospace">{{ t.referenceId }}</span>
                      </td>
                      <td>
                        <div class="fw-bold text-navy small">{{ t.requesterName }}</div>
                        <div class="d-flex align-items-center gap-1 mt-1">
                          <span class="badge rounded-pill border px-2 py-0" [ngClass]="getRoleBadgeClass(t.requesterRole)" style="font-size: 0.66rem;">
                            {{ t.requesterRole }}
                          </span>
                          <small class="text-muted text-truncate" style="max-width: 150px;">{{ t.requesterEmail }}</small>
                        </div>
                      </td>
                      <td>
                        <span class="small fw-semibold text-slate">{{ supportService.formatCategory(t.category) }}</span>
                      </td>
                      <td>
                        <div class="fw-semibold text-navy small">{{ t.subject }}</div>
                        <p class="text-slate small mb-0 text-truncate" style="max-width: 260px;">{{ t.description }}</p>
                        @if (t.messages && t.messages.length > 0) {
                          <small class="text-gold fw-semibold">{{ t.messages.length }} message(s) in thread</small>
                        }
                      </td>
                      <td>
                        <span class="badge rounded-pill small px-3 py-1" [ngClass]="getTicketStatusClass(t.status)">
                          {{ t.status.replace('_', ' ') }}
                        </span>
                      </td>
                      <td class="text-slate small">{{ t.createdAt | istDate:'date' }}</td>
                      <td class="text-end pe-4">
                        <button type="button" class="btn btn-outline-navy btn-sm rounded-pill px-3 py-1 fw-semibold" (click)="openTicketModal(t)">
                          Open Ticket →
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

      <!-- ========================================== -->
      <!-- TAB 2: COMPLAINTS                          -->
      <!-- ========================================== -->
      @if (activeTab() === 'REPORTS') {
        <div class="vb-surface overflow-hidden">
          @if (isLoadingReports()) {
            <div class="p-4">
              @for (i of [1,2,3]; track i) {
                <div class="vb-skeleton mb-2" style="height: 52px;"></div>
              }
            </div>
          } @else if (reports().length === 0) {
            <div class="vb-empty-state">
              <div class="vb-empty-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"></path><path d="m9 12 2 2 4-4"></path></svg>
              </div>
              <h5 class="fw-semibold text-navy mb-1">All Clear — Zero Complaints</h5>
              <p class="text-slate small mb-0">There are currently no platform complaints or moderation reports in the queue.</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table table-hover align-middle mb-0">
                <thead class="bg-light">
                  <tr class="small text-navy">
                    <th class="ps-4">REF / ID</th>
                    <th>REPORTER</th>
                    <th>CATEGORY / TARGET</th>
                    <th>REASON &amp; DETAILS</th>
                    <th>STATUS</th>
                    <th>DATE (IST)</th>
                    <th class="text-end pe-4">ACTION</th>
                  </tr>
                </thead>
                <tbody>
                  @for (r of reports(); track r.id) {
                    <tr>
                      <td class="ps-4">
                        <span class="badge bg-light text-navy border font-monospace">
                          {{ r.referenceId || ('CMP-' + r.id) }}
                        </span>
                      </td>
                      <td>
                        <div class="fw-bold text-navy small">{{ r.reporterName }}</div>
                        @if (r.reporterRole) {
                          <span class="badge rounded-pill border px-2 py-0" [ngClass]="getRoleBadgeClass(r.reporterRole)" style="font-size: 0.66rem;">
                            {{ r.reporterRole }}
                          </span>
                        }
                      </td>
                      <td>
                        <div class="fw-semibold text-navy small">{{ r.category || 'COMPLAINT' }}</div>
                        <small class="text-muted">{{ r.targetEntity }}</small>
                      </td>
                      <td>
                        <div class="fw-semibold text-navy small">{{ r.reason }}</div>
                        @if (r.details) {
                          <p class="text-slate small mb-0 text-truncate" style="max-width: 260px;">{{ r.details }}</p>
                        }
                      </td>
                      <td>
                        <app-status-badge [status]="r.status"></app-status-badge>
                      </td>
                      <td class="text-slate small">{{ r.createdAt | istDate:'date' }}</td>
                      <td class="text-end pe-4">
                        <button type="button" class="btn btn-outline-navy btn-sm rounded-pill px-3 py-1" (click)="openReportModal(r)">
                          Review / Update →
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

      <!-- ========================================== -->
      <!-- TAB 3: CUSTOMER PROCUREMENT ENQUIRIES      -->
      <!-- ========================================== -->
      @if (activeTab() === 'PROCUREMENT') {
        <div class="vb-surface overflow-hidden">
          <div class="p-3 border-bottom d-flex flex-column flex-md-row gap-3 justify-content-between align-items-md-center">
            <div class="d-flex flex-wrap gap-2 align-items-center">
              <span class="small fw-semibold text-navy">Filter Status:</span>
              <select class="form-select form-select-sm px-3" style="width: 180px;" [(ngModel)]="statusFilter" (change)="loadProcurementQueries()">
                <option value="ALL">All Statuses</option>
                <option value="SUBMITTED">Submitted (New)</option>
                <option value="UNDER_REVIEW">Under Review</option>
                <option value="NEEDS_INFORMATION">Needs Information</option>
                <option value="IN_PROGRESS">In Progress</option>
                <option value="RESOLVED">Resolved</option>
                <option value="REJECTED">Rejected</option>
                <option value="CLOSED">Closed</option>
              </select>
            </div>

            <div class="d-flex gap-2">
              <div class="input-group input-group-sm" style="max-width: 320px;">
                <span class="input-group-text bg-transparent border-end-0 text-muted">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                </span>
                <input
                  type="text"
                  class="form-control border-start-0"
                  placeholder="Search Ref ID, Customer, Subject..."
                  [(ngModel)]="searchQuery"
                  (keyup.enter)="loadProcurementQueries()" />
              </div>
              <button type="button" class="btn btn-outline-navy btn-sm" (click)="loadProcurementQueries()">
                Search
              </button>
            </div>
          </div>

          @if (isLoadingQueries()) {
            <div class="p-4">
              @for (i of [1,2,3]; track i) {
                <div class="vb-skeleton mb-2" style="height: 52px;"></div>
              }
            </div>
          } @else if (procurementQueries().length === 0) {
            <div class="vb-empty-state">
              <div class="vb-empty-icon">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path></svg>
              </div>
              <h5 class="fw-semibold text-navy mb-1">No procurement enquiries found</h5>
              <p class="text-slate small mb-0">No customer procurement enquiries match your current filter or search criteria.</p>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table vb-table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th class="ps-4">Ref ID</th>
                    <th>Customer</th>
                    <th>Category</th>
                    <th>Subject &amp; Requirement</th>
                    <th>Target</th>
                    <th>Budget / Seats</th>
                    <th>Status</th>
                    <th>Submitted (IST)</th>
                    <th class="text-end pe-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  @for (q of procurementQueries(); track q.id) {
                    <tr>
                      <td class="ps-4">
                        <span class="badge bg-gold text-navy fw-semibold font-mono">{{ q.referenceId }}</span>
                      </td>
                      <td>
                        <div class="fw-semibold text-navy small">{{ q.customerName }}</div>
                        <small class="text-muted">{{ q.customerEmail }}</small>
                      </td>
                      <td>
                        <span class="small fw-semibold text-slate">{{ formatCategory(q.category) }}</span>
                      </td>
                      <td>
                        <div class="fw-semibold text-navy small mb-0">{{ q.subject }}</div>
                        <p class="text-slate small mb-0 text-truncate" style="max-width: 240px;">{{ q.description }}</p>
                      </td>
                      <td>
                        @if (q.startupName) {
                          <div class="small fw-semibold text-navy">{{ q.startupName }}</div>
                        }
                        @if (q.productName) {
                          <div class="small text-gold">{{ q.productName }}</div>
                        }
                        @if (!q.startupName && !q.productName) {
                          <span class="text-muted small">Platform General</span>
                        }
                      </td>
                      <td>
                        @if (q.budgetInr) {
                          <div class="small fw-bold text-navy">{{ q.budgetInr | inrCurrency }}</div>
                        }
                        @if (q.quantity) {
                          <div class="small text-slate">{{ q.quantity }} seats</div>
                        }
                        @if (!q.budgetInr && !q.quantity) {
                          <span class="text-muted small">-</span>
                        }
                      </td>
                      <td>
                        <span class="badge rounded-pill small px-3 py-1" [ngClass]="getProcurementStatusClass(q.status)">
                          {{ q.status }}
                        </span>
                      </td>
                      <td class="text-slate small">{{ q.createdAt | istDate:'date' }}</td>
                      <td class="text-end pe-4">
                        <button type="button" class="btn btn-outline-primary btn-sm rounded-pill px-3 py-1 fw-semibold" (click)="openReviewModal(q)">
                          Review / Update →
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

      <!-- ========================================== -->
      <!-- MODAL 1: SUPPORT TICKET CONVERSATION       -->
      <!-- ========================================== -->
      @if (activeTicket(); as ticket) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.65); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered modal-lg modal-dialog-scrollable">
            <div class="modal-content border-0 shadow-lg rounded-4 vb-dash-card">
              <div class="modal-header border-bottom px-4 pt-4 pb-3" style="border-color: var(--border-color) !important;">
                <div>
                  <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                    <span class="badge bg-gold text-navy fw-bold font-monospace px-3 py-1">{{ ticket.referenceId }}</span>
                    <span class="badge rounded-pill border px-2 py-1" [ngClass]="getRoleBadgeClass(ticket.requesterRole)">
                      {{ ticket.requesterRole }}
                    </span>
                    <span class="badge rounded-pill px-2 py-1" [ngClass]="getTicketStatusClass(ticket.status)">
                      {{ ticket.status.replace('_', ' ') }}
                    </span>
                  </div>
                  <h5 class="modal-title fw-bold text-navy mb-0">{{ ticket.subject }}</h5>
                  <small class="text-slate">
                    {{ ticket.requesterName }} ({{ ticket.requesterEmail }}) • {{ supportService.formatCategory(ticket.category) }} • {{ ticket.createdAt | istDate:'datetime' }}
                  </small>
                </div>
                <button type="button" class="btn-close" (click)="activeTicket.set(null)"></button>
              </div>

              <div class="modal-body p-4">
                @if (ticketFeedback()) {
                  <div class="alert py-2 px-3 small rounded-3 mb-3" [ngClass]="ticketFeedback()!.type === 'error' ? 'alert-danger' : 'alert-success'">
                    {{ ticketFeedback()!.text }}
                  </div>
                }

                <!-- Original Issue Description -->
                <div class="p-3 rounded-4 border mb-3 bg-light">
                  <div class="d-flex justify-content-between align-items-center mb-1 small">
                    <strong class="text-navy">{{ ticket.requesterName }} ({{ ticket.requesterRole }})</strong>
                    <span class="text-muted">{{ ticket.createdAt | istDate:'datetime' }}</span>
                  </div>
                  <p class="text-navy small mb-0" style="white-space: pre-wrap;">{{ ticket.description }}</p>
                  @if (ticket.attachmentUrl) {
                    <div class="mt-2 pt-2 border-top small">
                      <a [href]="supportService.resolveAttachmentUrl(ticket.attachmentUrl)" target="_blank" rel="noopener noreferrer" class="text-gold fw-semibold text-decoration-none">
                        📎 {{ ticket.attachmentName || 'View Attachment' }} ↗
                      </a>
                    </div>
                  }
                </div>

                <!-- Conversation History -->
                <h6 class="fw-bold text-navy small text-uppercase mb-2" style="letter-spacing: 0.04em;">
                  Conversation History ({{ ticket.messages.length || 0 }})
                </h6>
                <div class="d-flex flex-column gap-2 mb-4" style="max-height: 260px; overflow-y: auto;">
                  @if (!ticket.messages || ticket.messages.length === 0) {
                    <div class="p-3 rounded-3 border text-center small text-slate">
                      No replies yet. Send a response below to update {{ ticket.requesterName }}.
                    </div>
                  } @else {
                    @for (m of ticket.messages; track m.id) {
                      <div class="p-3 rounded-3 border"
                           [ngClass]="m.senderRole === 'ADMIN' ? 'ticket-msg-admin' : 'ticket-msg-user'">
                        <div class="d-flex justify-content-between align-items-center mb-1 small">
                          <span class="fw-bold text-navy">
                            {{ m.senderRole === 'ADMIN' ? '🛡️ ' + m.senderName + ' (Admin Support)' : m.senderName + ' (' + m.senderRole + ')' }}
                          </span>
                          <span class="text-muted" style="font-size: 0.72rem;">{{ m.createdAt | istDate:'datetime' }}</span>
                        </div>
                        <div class="small text-navy" style="white-space: pre-wrap;">{{ m.message }}</div>
                        @if (m.attachmentUrl) {
                          <div class="mt-2 small">
                            <a [href]="supportService.resolveAttachmentUrl(m.attachmentUrl)" target="_blank" rel="noopener noreferrer" class="text-gold fw-semibold text-decoration-none">
                              📎 {{ m.attachmentName || 'Attachment' }} ↗
                            </a>
                          </div>
                        }
                      </div>
                    }
                  }
                </div>

                <!-- Admin Status & Reply Controls -->
                <div class="row g-3 mb-3 pt-2 border-top">
                  <div class="col-md-5">
                    <label class="form-label small fw-semibold text-navy">Ticket Status</label>
                    <select class="form-select rounded-3" [(ngModel)]="ticketModalStatus">
                      @for (st of supportStatuses; track st) {
                        <option [value]="st">{{ st.replace('_', ' ') }}</option>
                      }
                    </select>
                  </div>
                  <div class="col-md-7">
                    <label class="form-label small fw-semibold text-navy">Internal Admin Notes (Private)</label>
                    <input type="text" class="form-control rounded-3" [(ngModel)]="ticketModalNotes" placeholder="Internal triage note..." />
                  </div>
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Reply to {{ ticket.requesterName }}</label>
                  <textarea
                    rows="3"
                    class="form-control rounded-3"
                    [(ngModel)]="ticketReplyText"
                    placeholder="Write an official response visible in the user's Help & Support portal..."></textarea>
                </div>

                <div class="d-flex flex-wrap justify-content-between gap-2 pt-2">
                  <button
                    type="button"
                    class="btn btn-outline-navy btn-sm rounded-pill px-3"
                    [disabled]="isSavingTicket()"
                    (click)="saveTicketStatusOnly()">
                    Update Status Only
                  </button>
                  <div class="d-flex gap-2">
                    <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="activeTicket.set(null)">Close</button>
                    <button
                      type="button"
                      class="btn btn-gold rounded-pill px-4 fw-semibold"
                      [disabled]="isSavingTicket() || !ticketReplyText.trim()"
                      (click)="sendAdminTicketReply()">
                      {{ isSavingTicket() ? 'Sending...' : 'Send Reply &amp; Notify User' }}
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- ========================================== -->
      <!-- MODAL 2: COMPLAINT REVIEW                  -->
      <!-- ========================================== -->
      @if (activeReport(); as rep) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.65); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content border-0 shadow-lg rounded-4 vb-dash-card">
              <div class="modal-header border-bottom px-4 pt-4 pb-3" style="border-color: var(--border-color) !important;">
                <div>
                  <span class="badge bg-light text-navy border font-monospace mb-1">{{ rep.referenceId || ('CMP-' + rep.id) }}</span>
                  <h5 class="modal-title fw-bold text-navy mb-0">Complaint Review &amp; Resolution</h5>
                </div>
                <button type="button" class="btn-close" (click)="activeReport.set(null)"></button>
              </div>
              <div class="modal-body p-4">
                <div class="p-3 bg-light rounded-3 mb-3 small">
                  <div><strong>Reporter:</strong> {{ rep.reporterName }} ({{ rep.reporterRole || 'USER' }})</div>
                  <div><strong>Category:</strong> {{ rep.category || 'COMPLAINT' }} • <strong>Target:</strong> {{ rep.targetEntity }}</div>
                  <div class="mt-2"><strong>Reason:</strong> {{ rep.reason }}</div>
                  @if (rep.details) {
                    <div class="mt-1 text-slate" style="white-space: pre-wrap;">{{ rep.details }}</div>
                  }
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Status</label>
                  <select class="form-select rounded-3" [(ngModel)]="reportModalStatus">
                    <option value="OPEN">OPEN</option>
                    <option value="IN_PROGRESS">IN_PROGRESS</option>
                    <option value="RESOLVED">RESOLVED</option>
                    <option value="DISMISSED">DISMISSED</option>
                  </select>
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Admin Response (Visible to Reporter)</label>
                  <textarea rows="3" class="form-control rounded-3" [(ngModel)]="reportModalResponse" placeholder="Describe the action taken or resolution..."></textarea>
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Internal Notes</label>
                  <input type="text" class="form-control rounded-3" [(ngModel)]="reportModalNotes" placeholder="Internal moderation notes..." />
                </div>

                <div class="d-flex justify-content-end gap-2 pt-2">
                  <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="activeReport.set(null)">Cancel</button>
                  <button type="button" class="btn btn-gold rounded-pill px-4 fw-semibold" [disabled]="isSaving()" (click)="saveReportReview()">
                    {{ isSaving() ? 'Saving...' : 'Save &amp; Notify Reporter' }}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- ========================================== -->
      <!-- MODAL 3: PROCUREMENT QUERY REVIEW          -->
      <!-- ========================================== -->
      @if (activeReviewQuery()) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.65); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content border-0 shadow-lg rounded-4 vb-dash-card">
              <div class="modal-header border-bottom px-4 pt-4 pb-3" style="border-color: var(--border-color) !important;">
                <div>
                  <span class="badge bg-gold text-navy fw-bold px-3 py-1 mb-1">{{ activeReviewQuery()?.referenceId }}</span>
                  <h5 class="modal-title fw-bold text-navy mb-0">Procurement Enquiry Review Desk</h5>
                </div>
                <button type="button" class="btn-close" (click)="activeReviewQuery.set(null)"></button>
              </div>

              <div class="modal-body p-4">
                @if (saveSuccess()) {
                  <div class="alert alert-success py-2 px-3 small rounded-3 mb-3 text-center">
                    ✓ Enquiry updated successfully. Customer notified!
                  </div>
                }

                <div class="p-3 bg-light rounded-3 mb-3">
                  <div class="row g-2">
                    <div class="col-sm-6">
                      <span class="text-muted small">Customer Name:</span>
                      <strong class="text-navy ms-1">{{ activeReviewQuery()?.customerName }}</strong>
                    </div>
                    <div class="col-sm-6">
                      <span class="text-muted small">Email:</span>
                      <span class="text-navy ms-1">{{ activeReviewQuery()?.customerEmail }}</span>
                    </div>
                    @if (activeReviewQuery()?.customerPhone) {
                      <div class="col-sm-6">
                        <span class="text-muted small">Phone:</span>
                        <span class="text-navy ms-1">{{ activeReviewQuery()?.customerPhone }}</span>
                      </div>
                    }
                    <div class="col-sm-6">
                      <span class="text-muted small">Target:</span>
                      <span class="text-navy ms-1">
                        {{ activeReviewQuery()?.startupName || 'Platform General' }}
                        @if (activeReviewQuery()?.productName) {
                          - ({{ activeReviewQuery()?.productName }})
                        }
                      </span>
                    </div>
                  </div>
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Subject</label>
                  <input type="text" class="form-control rounded-3 bg-light" [value]="activeReviewQuery()?.subject" readonly />
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Customer Requirement Description</label>
                  <div class="p-3 bg-light rounded-3 small text-navy" style="white-space: pre-wrap; max-height: 140px; overflow-y: auto;">
                    {{ activeReviewQuery()?.description }}
                  </div>
                </div>

                <div class="row g-3 mb-3">
                  <div class="col-sm-4">
                    <label class="form-label small fw-semibold text-navy">Budget (INR)</label>
                    <input type="text" class="form-control rounded-3 bg-light" [value]="activeReviewQuery()?.budgetInr ? (activeReviewQuery()?.budgetInr! | inrCurrency) : 'Not specified'" readonly />
                  </div>
                  <div class="col-sm-4">
                    <label class="form-label small fw-semibold text-navy">Expected Seats / Qty</label>
                    <input type="text" class="form-control rounded-3 bg-light" [value]="activeReviewQuery()?.quantity || 'Not specified'" readonly />
                  </div>
                  <div class="col-sm-4">
                    <label class="form-label small fw-semibold text-navy">Timeline</label>
                    <input type="text" class="form-control rounded-3 bg-light" [value]="activeReviewQuery()?.timeline || 'Not specified'" readonly />
                  </div>
                </div>

                <hr class="my-3" style="border-color: var(--border-color) !important;" />

                <div class="row g-3 mb-3">
                  <div class="col-md-6">
                    <label class="form-label small fw-semibold text-navy">Update Desk Status <span class="text-danger">*</span></label>
                    <select class="form-select rounded-3" [(ngModel)]="modalStatus">
                      <option value="SUBMITTED">SUBMITTED (Awaiting Initial Action)</option>
                      <option value="UNDER_REVIEW">UNDER_REVIEW (SuperAdmin Reviewing)</option>
                      <option value="NEEDS_INFORMATION">NEEDS_INFORMATION (Requesting Clarification)</option>
                      <option value="IN_PROGRESS">IN_PROGRESS (Connecting with Founder/Vendor)</option>
                      <option value="RESOLVED">RESOLVED (RFP or Diligence Concluded)</option>
                      <option value="REJECTED">REJECTED (Out of Platform Scope)</option>
                      <option value="CLOSED">CLOSED (Archived / Inactive)</option>
                    </select>
                  </div>
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy d-flex justify-content-between">
                    <span>Customer-Visible Response</span>
                    <span class="text-success small">✉️ Visible in Customer Help &amp; Support Portal</span>
                  </label>
                  <textarea
                    rows="3"
                    class="form-control rounded-3"
                    [(ngModel)]="modalAdminResponse"
                    placeholder="Provide official resolution, quotation details, or instructions for the customer..."></textarea>
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy d-flex justify-content-between">
                    <span>Internal Admin Notes</span>
                    <span class="text-muted small">🔒 Private – Never displayed to customer</span>
                  </label>
                  <textarea
                    rows="2"
                    class="form-control rounded-3 bg-light"
                    [(ngModel)]="modalAdminNotes"
                    placeholder="Internal audit notes, founder discussions, or diligence records..."></textarea>
                </div>

                <div class="d-flex justify-content-end gap-2 pt-2">
                  <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="activeReviewQuery.set(null)">
                    Cancel
                  </button>
                  <button
                    type="button"
                    class="btn btn-gold rounded-pill px-4 fw-semibold"
                    [disabled]="isSaving()"
                    (click)="saveQueryReview()">
                    @if (isSaving()) {
                      <span class="spinner-border spinner-border-sm me-1" role="status"></span> Saving...
                    } @else {
                      Save &amp; Notify Customer
                    }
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
    .ticket-msg-admin {
      background-color: rgba(197, 138, 40, 0.08);
      border-color: rgba(197, 138, 40, 0.3) !important;
    }
    .ticket-msg-user {
      background-color: var(--color-bg-secondary);
    }
    :host-context([data-theme="dark"]) .ticket-msg-admin {
      background-color: rgba(233, 184, 95, 0.14) !important;
    }
  `]
})
export class AdminReportsComponent implements OnInit {
  private adminService = inject(AdminService);
  private procurementService = inject(ProcurementService);
  supportService = inject(SupportService);
  private route = inject(ActivatedRoute);

  activeTab = signal<AdminTab>('SUPPORT');
  readonly supportCategories = SUPPORT_CATEGORIES;
  readonly supportStatuses = SUPPORT_STATUSES;

  // Support Tickets State
  supportTickets = signal<SupportTicket[]>([]);
  isLoadingTickets = signal(false);
  ticketStatusFilter = 'ALL';
  ticketRoleFilter = 'ALL';
  ticketCategoryFilter = 'ALL';
  ticketSearchQuery = '';
  activeTicket = signal<SupportTicket | null>(null);
  ticketReplyText = '';
  ticketModalStatus = 'IN_PROGRESS';
  ticketModalNotes = '';
  isSavingTicket = signal(false);
  ticketFeedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  // Procurement State
  procurementQueries = signal<ProcurementQueryItem[]>([]);
  isLoadingQueries = signal(false);
  statusFilter = 'ALL';
  searchQuery = '';
  activeReviewQuery = signal<ProcurementQueryItem | null>(null);
  modalStatus = 'UNDER_REVIEW';
  modalAdminNotes = '';
  modalAdminResponse = '';
  isSaving = signal(false);
  saveSuccess = signal(false);

  // Reports / Complaints State
  reports = signal<AdminReportItem[]>([]);
  isLoadingReports = signal(false);
  activeReport = signal<AdminReportItem | null>(null);
  reportModalStatus = 'OPEN';
  reportModalResponse = '';
  reportModalNotes = '';

  openSupportCount = computed(() =>
    this.supportTickets().filter(t => ['OPEN', 'IN_PROGRESS', 'WAITING_FOR_USER'].includes(t.status)).length
  );

  pendingQueriesCount = computed(() =>
    this.procurementQueries().filter(q => ['SUBMITTED', 'UNDER_REVIEW', 'NEEDS_INFORMATION', 'IN_PROGRESS'].includes(q.status)).length
  );

  openReportsCount = computed(() =>
    this.reports().filter(r => ['OPEN', 'IN_PROGRESS'].includes(r.status)).length
  );

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const tab = (params['tab'] || '').toUpperCase();
      if (tab === 'REPORTS' || tab === 'PROCUREMENT' || tab === 'SUPPORT') {
        this.activeTab.set(tab as AdminTab);
      }
    });
    this.loadSupportTickets();
    this.loadReports();
    this.loadProcurementQueries();
  }

  refreshCurrentTab(): void {
    this.loadSupportTickets();
    this.loadReports();
    this.loadProcurementQueries();
  }

  loadSupportTickets(): void {
    this.isLoadingTickets.set(true);
    this.supportService.getAdminTickets({
      status: this.ticketStatusFilter,
      role: this.ticketRoleFilter,
      category: this.ticketCategoryFilter,
      search: this.ticketSearchQuery
    }).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.supportTickets.set(res.data);
        }
        this.isLoadingTickets.set(false);
      },
      error: () => this.isLoadingTickets.set(false)
    });
  }

  openTicketModal(ticket: SupportTicket): void {
    this.ticketFeedback.set(null);
    this.ticketReplyText = '';
    this.ticketModalStatus = ticket.status;
    this.ticketModalNotes = ticket.adminNotes || '';
    this.activeTicket.set(ticket);

    this.supportService.getAdminTicketDetail(ticket.id).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.activeTicket.set(res.data);
          this.ticketModalStatus = res.data.status;
          this.ticketModalNotes = res.data.adminNotes || '';
        }
      }
    });
  }

  sendAdminTicketReply(): void {
    const t = this.activeTicket();
    if (!t || !this.ticketReplyText.trim()) return;
    this.isSavingTicket.set(true);
    this.ticketFeedback.set(null);

    this.supportService.replyAsAdmin(t.id, {
      message: this.ticketReplyText.trim(),
      status: this.ticketModalStatus,
      adminNotes: this.ticketModalNotes
    }).subscribe({
      next: (res) => {
        this.isSavingTicket.set(false);
        if (res.success && res.data) {
          this.activeTicket.set(res.data);
          this.ticketReplyText = '';
          this.ticketModalStatus = res.data.status;
          this.supportTickets.update(list => list.map(item => item.id === res.data.id ? res.data : item));
          this.ticketFeedback.set({ type: 'success', text: 'Reply sent and user notified.' });
        }
      },
      error: (err) => {
        this.isSavingTicket.set(false);
        this.ticketFeedback.set({ type: 'error', text: err?.error?.message || 'Failed to send reply.' });
      }
    });
  }

  saveTicketStatusOnly(): void {
    const t = this.activeTicket();
    if (!t) return;
    this.isSavingTicket.set(true);
    this.ticketFeedback.set(null);

    this.supportService.updateTicketStatus(t.id, {
      status: this.ticketModalStatus,
      adminNotes: this.ticketModalNotes
    }).subscribe({
      next: (res) => {
        this.isSavingTicket.set(false);
        if (res.success && res.data) {
          this.activeTicket.set(res.data);
          this.supportTickets.update(list => list.map(item => item.id === res.data.id ? res.data : item));
          this.ticketFeedback.set({ type: 'success', text: 'Ticket status updated and user notified.' });
        }
      },
      error: (err) => {
        this.isSavingTicket.set(false);
        this.ticketFeedback.set({ type: 'error', text: err?.error?.message || 'Failed to update ticket status.' });
      }
    });
  }

  loadProcurementQueries(): void {
    this.isLoadingQueries.set(true);
    this.procurementService.getAdminQueries(this.statusFilter, this.searchQuery).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.procurementQueries.set(res.data);
        }
        this.isLoadingQueries.set(false);
      },
      error: () => this.isLoadingQueries.set(false)
    });
  }

  loadReports(): void {
    this.isLoadingReports.set(true);
    this.adminService.getReports().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.reports.set(res.data);
        }
        this.isLoadingReports.set(false);
      },
      error: () => this.isLoadingReports.set(false)
    });
  }

  openReportModal(rep: AdminReportItem): void {
    this.activeReport.set(rep);
    this.reportModalStatus = rep.status || 'OPEN';
    this.reportModalResponse = rep.adminResponse || '';
    this.reportModalNotes = rep.adminNotes || '';
  }

  saveReportReview(): void {
    const rep = this.activeReport();
    if (!rep) return;
    this.isSaving.set(true);
    this.adminService.updateReportStatus(rep.id, this.reportModalStatus, {
      adminResponse: this.reportModalResponse,
      adminNotes: this.reportModalNotes
    }).subscribe({
      next: (res) => {
        this.isSaving.set(false);
        if (res.success && res.data) {
          this.reports.update(list => list.map(r => r.id === rep.id ? res.data : r));
          this.activeReport.set(null);
        }
      },
      error: () => {
        this.isSaving.set(false);
      }
    });
  }

  openReviewModal(query: ProcurementQueryItem): void {
    this.activeReviewQuery.set(query);
    this.modalStatus = query.status || 'UNDER_REVIEW';
    this.modalAdminNotes = query.adminNotes || '';
    this.modalAdminResponse = query.adminResponse || '';
    this.saveSuccess.set(false);
  }

  saveQueryReview(): void {
    const q = this.activeReviewQuery();
    if (!q) return;

    this.isSaving.set(true);
    this.procurementService.updateQueryStatus(q.id, {
      status: this.modalStatus,
      adminNotes: this.modalAdminNotes,
      adminResponse: this.modalAdminResponse
    }).subscribe({
      next: (res) => {
        this.isSaving.set(false);
        if (res.success && res.data) {
          this.saveSuccess.set(true);
          this.procurementQueries.update(list => list.map(item => item.id === q.id ? res.data : item));
          setTimeout(() => {
            this.activeReviewQuery.set(null);
          }, 900);
        }
      },
      error: () => {
        this.isSaving.set(false);
      }
    });
  }

  getRoleBadgeClass(role: string): string {
    switch ((role || '').toUpperCase()) {
      case 'FOUNDER': return 'bg-warning-subtle text-warning-emphasis border-warning-subtle';
      case 'INVESTOR': return 'bg-success-subtle text-success border-success-subtle';
      case 'CUSTOMER': return 'bg-info-subtle text-info-emphasis border-info-subtle';
      default: return 'bg-light text-navy';
    }
  }

  getTicketStatusClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'OPEN': return 'bg-danger-subtle text-danger border border-danger-subtle';
      case 'IN_PROGRESS': return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      case 'WAITING_FOR_USER': return 'bg-info-subtle text-info-emphasis border border-info-subtle';
      case 'RESOLVED':
      case 'CLOSED': return 'bg-success-subtle text-success border border-success-subtle';
      default: return 'bg-light text-navy border';
    }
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

  getProcurementStatusClass(status: string): string {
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
