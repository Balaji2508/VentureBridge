import { Component, Input, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  SupportService,
  SupportTicket,
  ComplaintReport,
  SUPPORT_CATEGORIES
} from '../../../core/services/support.service';
import { IndiaFormValidators } from '../../../core/validators/india-form.validators';
import { applyServerValidationErrors, getControlErrorMessage, showFieldError } from '../../../core/validators/form-error.util';
import { IstDatePipe } from '../../pipes/ist-date.pipe';

@Component({
  selector: 'app-support-tickets-panel',
  standalone: true,
  imports: [CommonModule, FormsModule, ReactiveFormsModule, IstDatePipe],
  template: `
    <div class="support-tickets-panel">
      <!-- Sub-Navigation Tabs -->
      <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-4">
        <div class="vb-segmented">
          <button
            type="button"
            class="btn btn-sm"
            [class.active]="subTab() === 'RAISE'"
            (click)="subTab.set('RAISE')">
            Raise Support Ticket
          </button>
          <button
            type="button"
            class="btn btn-sm d-inline-flex align-items-center gap-2"
            [class.active]="subTab() === 'MY_TICKETS'"
            (click)="subTab.set('MY_TICKETS')">
            <span>My Tickets</span>
            <span class="badge rounded-pill badge-gold-subtle py-0 px-2" style="font-size: 0.68rem;">{{ tickets().length }}</span>
          </button>
          <button
            type="button"
            class="btn btn-sm d-inline-flex align-items-center gap-2"
            [class.active]="subTab() === 'COMPLAINTS'"
            (click)="subTab.set('COMPLAINTS')">
            <span>File / Track Complaint</span>
            @if (complaints().length > 0) {
              <span class="badge rounded-pill badge-gold-subtle py-0 px-2" style="font-size: 0.68rem;">{{ complaints().length }}</span>
            }
          </button>
        </div>

        <button type="button" class="btn btn-pill-subtle btn-sm" (click)="loadAll()">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"/></svg>
          <span>Refresh</span>
        </button>
      </div>

      <!-- TAB 1: RAISE SUPPORT TICKET -->
      @if (subTab() === 'RAISE') {
        <div class="card border-0 shadow-sm rounded-4 p-4 vb-dash-card">
          <h5 class="fw-bold text-navy mb-1">{{ title }}</h5>
          <p class="text-slate small mb-4">Submit a tracked support request directly to the VentureBridge Admin Support Desk.</p>

          @if (createdTicket(); as created) {
            <div class="alert alert-success border-0 rounded-4 p-4 mb-3">
              <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3">
                <div>
                  <div class="fw-bold fs-6 mb-1">✓ Support Ticket Submitted!</div>
                  <div class="small">
                    Reference ID: <strong class="font-monospace">{{ created.referenceId }}</strong> • Status: <strong>{{ created.status }}</strong>
                  </div>
                </div>
                <div class="d-flex gap-2">
                  <button type="button" class="btn btn-outline-success btn-sm rounded-pill px-3" (click)="openTicket(created)">
                    View Ticket Thread
                  </button>
                  <button type="button" class="btn btn-gold btn-sm rounded-pill px-3" (click)="resetTicketForm()">
                    Submit Another
                  </button>
                </div>
              </div>
            </div>
          } @else {
            @if (ticketFormError()) {
              <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3">{{ ticketFormError() }}</div>
            }

            <form [formGroup]="ticketForm" (ngSubmit)="submitTicket()" novalidate>
              <div class="row g-3 mb-3">
                <div class="col-md-5">
                  <label class="form-label small fw-semibold text-navy" for="sup-category">
                    Category <span class="text-danger">*</span>
                  </label>
                  <select id="sup-category" class="form-select rounded-3" formControlName="category" [class.is-invalid]="hasTicketError('category')">
                    @for (cat of categories; track cat.value) {
                      <option [value]="cat.value">{{ cat.label }}</option>
                    }
                  </select>
                  @if (hasTicketError('category')) {
                    <div class="invalid-feedback d-block small">{{ getTicketError('category', { required: 'Please select a category.' }) }}</div>
                  }
                </div>

                <div class="col-md-7">
                  <label class="form-label small fw-semibold text-navy" for="sup-subject">
                    Subject <span class="text-danger">*</span>
                  </label>
                  <input
                    id="sup-subject"
                    type="text"
                    class="form-control rounded-3"
                    formControlName="subject"
                    placeholder="Brief summary of your issue or question"
                    [class.is-invalid]="hasTicketError('subject')" />
                  @if (hasTicketError('subject')) {
                    <div class="invalid-feedback d-block small">{{ getTicketError('subject', { required: 'Please enter a ticket subject.' }) }}</div>
                  }
                </div>
              </div>

              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy" for="sup-desc">
                  Detailed Description <span class="text-danger">*</span>
                </label>
                <textarea
                  id="sup-desc"
                  rows="4"
                  class="form-control rounded-3"
                  formControlName="description"
                  placeholder="Describe the issue clearly, including steps, startup name, or transaction reference if applicable..."
                  [class.is-invalid]="hasTicketError('description')"></textarea>
                @if (hasTicketError('description')) {
                  <div class="invalid-feedback d-block small">{{ getTicketError('description', { required: 'Please provide a detailed description.' }) }}</div>
                }
              </div>

              <div class="mb-4">
                <label class="form-label small fw-semibold text-navy" for="sup-file">
                  Supporting Attachment (Optional – PDF, PNG, JPG, DOC/DOCX, max 10 MB)
                </label>
                <input
                  id="sup-file"
                  type="file"
                  class="form-control rounded-3"
                  accept=".pdf,.png,.jpg,.jpeg,.doc,.docx"
                  (change)="onTicketFileSelected($event)" />
                @if (attachmentError()) {
                  <div class="invalid-feedback d-block small">{{ attachmentError() }}</div>
                } @else if (uploadingAttachment()) {
                  <div class="small text-gold mt-1">Uploading attachment...</div>
                } @else if (uploadedAttachmentName()) {
                  <div class="small text-success mt-1">✓ Attached: {{ uploadedAttachmentName() }}</div>
                }
              </div>

              <button type="submit" class="btn btn-gold rounded-pill px-4 py-2 fw-semibold" [disabled]="submittingTicket() || uploadingAttachment()">
                {{ submittingTicket() ? 'Submitting Ticket...' : 'Submit Support Ticket' }}
              </button>
            </form>
          }
        </div>
      }

      <!-- TAB 2: MY SUPPORT TICKETS -->
      @if (subTab() === 'MY_TICKETS') {
        <div class="card border-0 shadow-sm rounded-4 vb-dash-card overflow-hidden">
          @if (isLoadingTickets()) {
            <div class="text-center py-5">
              <div class="spinner-border spinner-border-sm text-gold" role="status"></div>
              <div class="small text-slate mt-2">Loading your support tickets...</div>
            </div>
          } @else if (tickets().length === 0) {
            <div class="vb-empty-state border-0">
              <div class="vb-kpi-icon vb-kpi-icon-gold mx-auto mb-3">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/></svg>
              </div>
              <h5 class="fw-semibold text-navy mb-1">No Support Tickets Yet</h5>
              <p class="text-slate small mb-3">Tickets you raise appear here with status updates and Admin responses.</p>
              <button type="button" class="btn btn-gold btn-sm" (click)="subTab.set('RAISE')">
                Raise First Ticket
              </button>
            </div>
          } @else {
            <div class="table-responsive">
              <table class="table vb-table table-hover align-middle mb-0">
                <thead>
                  <tr>
                    <th class="ps-4">Ticket ID</th>
                    <th>Category</th>
                    <th>Subject</th>
                    <th>Status</th>
                    <th>Updated (IST)</th>
                    <th class="text-end pe-4">Action</th>
                  </tr>
                </thead>
                <tbody>
                  @for (t of tickets(); track t.id) {
                    <tr>
                      <td class="ps-4">
                        <span class="badge bg-gold text-navy font-monospace fw-bold">{{ t.referenceId }}</span>
                      </td>
                      <td>{{ supportService.formatCategory(t.category) }}</td>
                      <td>
                        <div class="fw-bold text-navy">{{ t.subject }}</div>
                        <div class="text-slate text-truncate" style="max-width: 280px;">{{ t.description }}</div>
                        @if (t.messages && t.messages.length > 0) {
                          <small class="text-gold fw-semibold">{{ t.messages.length }} reply/replies</small>
                        }
                      </td>
                      <td>
                        <span class="badge rounded-pill px-2 py-1" [ngClass]="getStatusClass(t.status)">
                          {{ t.status.replace('_', ' ') }}
                        </span>
                      </td>
                      <td class="text-slate">{{ t.updatedAt | istDate:'datetime' }}</td>
                      <td class="text-end pe-4">
                        <button type="button" class="btn btn-outline-navy btn-sm rounded-pill px-3" (click)="openTicket(t)">
                          Open Conversation →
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

      <!-- TAB 3: FILE OR TRACK A COMPLAINT -->
      @if (subTab() === 'COMPLAINTS') {
        <div class="row g-4">
          <div class="col-lg-5">
            <div class="vb-surface p-4 h-100">
              <h5 class="fw-semibold text-navy mb-2">Report an Issue or Complaint</h5>
              <p class="text-slate small mb-3">Flag suspicious behavior, policy breaches, or vendor disputes for Admin review.</p>

              @if (complaintSuccess()) {
                <div class="alert alert-success py-2 px-3 small rounded-3 mb-3">{{ complaintSuccess() }}</div>
              }
              @if (complaintError()) {
                <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3">{{ complaintError() }}</div>
              }

              <form [formGroup]="complaintForm" (ngSubmit)="submitComplaint()" novalidate>
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Complaint Category <span class="text-danger">*</span></label>
                  <select class="form-select rounded-3" formControlName="category">
                    <option value="COMPLAINT">General Platform Complaint</option>
                    <option value="STARTUP_CONDUCT">Startup Misrepresentation / Compliance</option>
                    <option value="PAYMENT_DISPUTE">Payment / Invoice Dispute</option>
                    <option value="COMMUNICATION_ABUSE">Communication / Spam</option>
                  </select>
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Reason / Summary <span class="text-danger">*</span></label>
                  <input
                    type="text"
                    class="form-control rounded-3"
                    formControlName="reason"
                    placeholder="Concise complaint summary"
                    [class.is-invalid]="hasComplaintError('reason')" />
                  @if (hasComplaintError('reason')) {
                    <div class="invalid-feedback d-block small">{{ getComplaintError('reason', { required: 'Please enter a complaint summary.' }) }}</div>
                  }
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Details <span class="text-danger">*</span></label>
                  <textarea
                    rows="4"
                    class="form-control rounded-3"
                    formControlName="details"
                    placeholder="Include dates, startup/user names, and factual context..."
                    [class.is-invalid]="hasComplaintError('details')"></textarea>
                  @if (hasComplaintError('details')) {
                    <div class="invalid-feedback d-block small">{{ getComplaintError('details', { required: 'Please provide complaint details.' }) }}</div>
                  }
                </div>

                <button type="submit" class="btn btn-gold w-100 rounded-pill py-2 fw-semibold" [disabled]="submittingComplaint()">
                  {{ submittingComplaint() ? 'Submitting...' : 'Submit Complaint' }}
                </button>
              </form>
            </div>
          </div>

          <div class="col-lg-7">
            <div class="vb-surface p-4 h-100">
              <h5 class="fw-semibold text-navy mb-3">My Submitted Complaints</h5>
              @if (complaints().length === 0) {
                <div class="text-center py-5 text-slate small">
                  No complaints submitted yet.
                </div>
              } @else {
                <div class="d-flex flex-column gap-3">
                  @for (c of complaints(); track c.id) {
                    <div class="p-3 rounded-3 border bg-light">
                      <div class="d-flex justify-content-between align-items-start gap-2 mb-1">
                        <div>
                          <span class="badge bg-white text-navy border font-monospace me-2">{{ c.referenceId || ('CMP-' + c.id) }}</span>
                          <strong class="text-navy small">{{ c.reason }}</strong>
                        </div>
                        <span class="badge rounded-pill small" [ngClass]="getStatusClass(c.status)">{{ c.status }}</span>
                      </div>
                      @if (c.details) {
                        <p class="text-slate small mb-2">{{ c.details }}</p>
                      }
                      @if (c.adminResponse) {
                        <div class="p-2 rounded-3 bg-white border small text-success">
                          <strong>Admin Response:</strong> {{ c.adminResponse }}
                        </div>
                      }
                      <div class="text-muted mt-1" style="font-size: 0.7rem;">Filed {{ c.createdAt | istDate:'datetime' }}</div>
                    </div>
                  }
                </div>
              }
            </div>
          </div>
        </div>
      }

      <!-- TICKET DETAIL & THREAD MODAL -->
      @if (activeTicket(); as ticket) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 720px;">
            <div class="d-flex justify-content-between align-items-start pb-3 border-bottom mb-3">
              <div>
                <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <span class="badge bg-gold text-navy font-monospace fw-bold">{{ ticket.referenceId }}</span>
                  <span class="badge rounded-pill px-2 py-1" [ngClass]="getStatusClass(ticket.status)">
                    {{ ticket.status.replace('_', ' ') }}
                  </span>
                  <span class="small text-slate">{{ supportService.formatCategory(ticket.category) }}</span>
                </div>
                <h5 class="fw-bold text-navy mb-0">{{ ticket.subject }}</h5>
              </div>
              <button type="button" class="btn-close" (click)="activeTicket.set(null)"></button>
            </div>

            @if (replyFeedback()) {
              <div class="alert py-2 px-3 small rounded-3 mb-3" [ngClass]="replyFeedback()!.type === 'error' ? 'alert-danger' : 'alert-success'">
                {{ replyFeedback()!.text }}
              </div>
            }

            <!-- Initial Ticket Body -->
            <div class="p-3 rounded-4 border bg-light mb-3 small">
              <div class="d-flex justify-content-between text-muted mb-1">
                <strong class="text-navy">You ({{ ticket.requesterRole }})</strong>
                <span>{{ ticket.createdAt | istDate:'datetime' }}</span>
              </div>
              <div class="text-navy" style="white-space: pre-wrap;">{{ ticket.description }}</div>
              @if (ticket.attachmentUrl) {
                <div class="mt-2 pt-2 border-top">
                  <a [href]="supportService.resolveAttachmentUrl(ticket.attachmentUrl)" target="_blank" rel="noopener noreferrer" class="text-gold fw-semibold text-decoration-none">
                    📎 {{ ticket.attachmentName || 'Attachment' }} ↗
                  </a>
                </div>
              }
            </div>

            <!-- Thread History -->
            <div class="d-flex flex-column gap-2 mb-3" style="max-height: 260px; overflow-y: auto;">
              @for (m of ticket.messages; track m.id) {
                <div class="p-3 rounded-3 border small" [ngClass]="m.senderRole === 'ADMIN' ? 'thread-admin' : 'thread-self'">
                  <div class="d-flex justify-content-between align-items-center mb-1">
                    <strong class="text-navy">
                      {{ m.senderRole === 'ADMIN' ? 'VentureBridge Support (' + m.senderName + ')' : 'You' }}
                    </strong>
                    <span class="text-muted" style="font-size: 0.72rem;">{{ m.createdAt | istDate:'datetime' }}</span>
                  </div>
                  <div class="text-navy" style="white-space: pre-wrap;">{{ m.message }}</div>
                </div>
              }
            </div>

            @if (ticket.status !== 'CLOSED') {
              <div class="pt-3 border-top">
                <label class="form-label small fw-semibold text-navy">Add Follow-up Reply</label>
                <textarea
                  rows="3"
                  class="form-control rounded-3 mb-2"
                  [(ngModel)]="replyText"
                  placeholder="Write a reply to VentureBridge Support..."></textarea>
                <div class="d-flex justify-content-end gap-2">
                  <button type="button" class="btn btn-outline-secondary btn-sm rounded-pill px-3" (click)="activeTicket.set(null)">Close</button>
                  <button
                    type="button"
                    class="btn btn-gold btn-sm rounded-pill px-4 fw-semibold"
                    [disabled]="sendingReply() || !replyText.trim()"
                    (click)="sendReply()">
                    {{ sendingReply() ? 'Sending...' : 'Send Reply' }}
                  </button>
                </div>
              </div>
            } @else {
              <div class="alert alert-secondary small py-2 px-3 rounded-3 mb-0">
                This ticket is closed. Raise a new ticket if you need further assistance.
              </div>
            }
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .thread-admin {
      background-color: rgba(197, 138, 40, 0.08);
      border-color: rgba(197, 138, 40, 0.35) !important;
    }
    .thread-self {
      background-color: var(--color-card-primary);
    }
    :host-context([data-theme="dark"]) .thread-admin {
      background-color: rgba(233, 184, 95, 0.14) !important;
    }
  `]
})
export class SupportTicketsPanelComponent implements OnInit {
  @Input() title = 'Submit a Support Ticket';
  @Input() defaultCategory = 'OTHER';

  supportService = inject(SupportService);
  private fb = inject(FormBuilder);

  readonly categories = SUPPORT_CATEGORIES;
  subTab = signal<'RAISE' | 'MY_TICKETS' | 'COMPLAINTS'>('RAISE');

  tickets = signal<SupportTicket[]>([]);
  complaints = signal<ComplaintReport[]>([]);
  isLoadingTickets = signal(false);

  createdTicket = signal<SupportTicket | null>(null);
  submittingTicket = signal(false);
  ticketSubmitted = false;
  ticketFormError = signal<string | null>(null);

  uploadingAttachment = signal(false);
  uploadedAttachmentUrl = signal<string | undefined>(undefined);
  uploadedAttachmentName = signal<string | undefined>(undefined);
  attachmentError = signal<string | null>(null);

  activeTicket = signal<SupportTicket | null>(null);
  replyText = '';
  sendingReply = signal(false);
  replyFeedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  complaintSubmitted = false;
  submittingComplaint = signal(false);
  complaintSuccess = signal<string | null>(null);
  complaintError = signal<string | null>(null);

  ticketForm: FormGroup = this.fb.group({
    category: ['OTHER', Validators.required],
    subject: ['', [IndiaFormValidators.trimmedRequired, Validators.maxLength(200)]],
    description: ['', [IndiaFormValidators.trimmedRequired]]
  });

  complaintForm: FormGroup = this.fb.group({
    category: ['COMPLAINT', Validators.required],
    reason: ['', [IndiaFormValidators.trimmedRequired, Validators.maxLength(150)]],
    details: ['', [IndiaFormValidators.trimmedRequired]]
  });

  ngOnInit(): void {
    if (this.defaultCategory) {
      this.ticketForm.patchValue({ category: this.defaultCategory });
    }
    this.loadAll();
  }

  loadAll(): void {
    this.isLoadingTickets.set(true);
    this.supportService.getMyTickets().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.tickets.set(res.data);
        }
        this.isLoadingTickets.set(false);
      },
      error: () => this.isLoadingTickets.set(false)
    });
    this.supportService.getMyComplaints().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.complaints.set(res.data);
        }
      }
    });
  }

  hasTicketError(name: string): boolean {
    return showFieldError(this.ticketForm.get(name), this.ticketSubmitted);
  }

  getTicketError(name: string, labels: { required?: string } = {}): string {
    return getControlErrorMessage(this.ticketForm.get(name), labels);
  }

  hasComplaintError(name: string): boolean {
    return showFieldError(this.complaintForm.get(name), this.complaintSubmitted);
  }

  getComplaintError(name: string, labels: { required?: string } = {}): string {
    return getControlErrorMessage(this.complaintForm.get(name), labels);
  }

  onTicketFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    this.attachmentError.set(null);
    if (!file) {
      this.uploadedAttachmentUrl.set(undefined);
      this.uploadedAttachmentName.set(undefined);
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      this.attachmentError.set('Attachment must not exceed 10 MB.');
      input.value = '';
      return;
    }
    const lower = file.name.toLowerCase();
    if (!/\.(pdf|png|jpg|jpeg|doc|docx)$/.test(lower)) {
      this.attachmentError.set('Allowed formats: PDF, PNG, JPG, DOC, DOCX.');
      input.value = '';
      return;
    }

    this.uploadingAttachment.set(true);
    this.supportService.uploadAttachment(file).subscribe({
      next: (res) => {
        this.uploadingAttachment.set(false);
        if (res.success && res.data) {
          this.uploadedAttachmentUrl.set(res.data.fileUrl);
          this.uploadedAttachmentName.set(res.data.originalName || file.name);
        }
      },
      error: (err) => {
        this.uploadingAttachment.set(false);
        this.attachmentError.set(err?.error?.message || 'Failed to upload attachment.');
      }
    });
  }

  submitTicket(): void {
    this.ticketSubmitted = true;
    this.ticketFormError.set(null);
    if (this.ticketForm.invalid) {
      this.ticketForm.markAllAsTouched();
      this.ticketFormError.set('Please complete all required support ticket fields.');
      return;
    }

    this.submittingTicket.set(true);
    const val = this.ticketForm.value;
    this.supportService.createTicket({
      category: val.category,
      subject: String(val.subject).trim(),
      description: String(val.description).trim(),
      attachmentUrl: this.uploadedAttachmentUrl(),
      attachmentName: this.uploadedAttachmentName()
    }).subscribe({
      next: (res) => {
        this.submittingTicket.set(false);
        if (res.success && res.data) {
          this.createdTicket.set(res.data);
          this.tickets.update(list => [res.data, ...list]);
        }
      },
      error: (err) => {
        this.submittingTicket.set(false);
        this.ticketFormError.set(applyServerValidationErrors(this.ticketForm, err));
      }
    });
  }

  resetTicketForm(): void {
    this.ticketSubmitted = false;
    this.createdTicket.set(null);
    this.ticketFormError.set(null);
    this.uploadedAttachmentUrl.set(undefined);
    this.uploadedAttachmentName.set(undefined);
    this.attachmentError.set(null);
    this.ticketForm.reset({ category: this.defaultCategory || 'OTHER', subject: '', description: '' });
  }

  openTicket(ticket: SupportTicket): void {
    this.replyFeedback.set(null);
    this.replyText = '';
    this.activeTicket.set(ticket);
    this.supportService.getMyTicketDetail(ticket.id).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.activeTicket.set(res.data);
        }
      }
    });
  }

  sendReply(): void {
    const t = this.activeTicket();
    if (!t || !this.replyText.trim()) return;
    this.sendingReply.set(true);
    this.replyFeedback.set(null);

    this.supportService.replyAsUser(t.id, { message: this.replyText.trim() }).subscribe({
      next: (res) => {
        this.sendingReply.set(false);
        if (res.success && res.data) {
          this.activeTicket.set(res.data);
          this.replyText = '';
          this.tickets.update(list => list.map(item => item.id === res.data.id ? res.data : item));
          this.replyFeedback.set({ type: 'success', text: 'Reply sent to VentureBridge Support.' });
        }
      },
      error: (err) => {
        this.sendingReply.set(false);
        this.replyFeedback.set({ type: 'error', text: err?.error?.message || 'Failed to send reply.' });
      }
    });
  }

  submitComplaint(): void {
    this.complaintSubmitted = true;
    this.complaintSuccess.set(null);
    this.complaintError.set(null);
    if (this.complaintForm.invalid) {
      this.complaintForm.markAllAsTouched();
      this.complaintError.set('Please complete all required complaint fields.');
      return;
    }

    this.submittingComplaint.set(true);
    const val = this.complaintForm.value;
    this.supportService.submitComplaint({
      category: val.category,
      reason: String(val.reason).trim(),
      details: String(val.details).trim()
    }).subscribe({
      next: (res) => {
        this.submittingComplaint.set(false);
        if (res.success && res.data) {
          this.complaints.update(list => [res.data, ...list]);
          this.complaintSubmitted = false;
          this.complaintForm.reset({ category: 'COMPLAINT', reason: '', details: '' });
          this.complaintSuccess.set(`Complaint logged (${res.data.referenceId || '#' + res.data.id}) and sent to Admin Governance Desk.`);
        }
      },
      error: (err) => {
        this.submittingComplaint.set(false);
        this.complaintError.set(applyServerValidationErrors(this.complaintForm, err));
      }
    });
  }

  getStatusClass(status: string): string {
    switch ((status || '').toUpperCase()) {
      case 'OPEN': return 'bg-danger-subtle text-danger border border-danger-subtle';
      case 'IN_PROGRESS': return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      case 'WAITING_FOR_USER': return 'bg-info-subtle text-info-emphasis border border-info-subtle';
      case 'RESOLVED':
      case 'CLOSED': return 'bg-success-subtle text-success border border-success-subtle';
      case 'DISMISSED': return 'bg-secondary-subtle text-secondary border border-secondary-subtle';
      default: return 'bg-light text-navy border';
    }
  }
}
