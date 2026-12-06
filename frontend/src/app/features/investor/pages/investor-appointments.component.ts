import { Component, ElementRef, OnDestroy, OnInit, ViewChild, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription, forkJoin, interval, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AppointmentService } from '../../../core/services/appointment.service';
import { MessageService } from '../../../core/services/message.service';
import { AuthService } from '../../../core/services/auth.service';
import { Appointment } from '../../../core/models/appointment.models';
import { ChatMessage, ConversationSummary } from '../../../core/models/message.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-investor-appointments',
  standalone: true,
  imports: [CommonModule, FormsModule, IstDatePipe],
  template: `
    <div class="investor-appointments-page">
      <!-- Page Header & Integrated Tab Switcher -->
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Schedule &amp; Stakeholder Inbox</div>
          <h1 class="vb-page-title">Pitch Sessions &amp; Founder Communications</h1>
          <p class="vb-page-subtitle">Manage scheduled founder meetings (IST) and direct deal room conversations</p>
        </div>

        <div class="vb-segmented" role="tablist" aria-label="Appointments and Messages">
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeSection() === 'appointments'"
            class="btn btn-sm"
            [class.active]="activeSection() === 'appointments'"
            (click)="switchSection('appointments')">
            Appointments ({{ appointments().length }})
          </button>
          <button
            type="button"
            role="tab"
            [attr.aria-selected]="activeSection() === 'messages'"
            class="btn btn-sm d-inline-flex align-items-center gap-2"
            [class.active]="activeSection() === 'messages'"
            (click)="switchSection('messages')">
            <span>Messages</span>
            @if (unreadTotal() > 0) {
              <span class="badge rounded-pill bg-danger text-white" style="font-size: 0.65rem;">
                {{ unreadTotal() }}
              </span>
            }
          </button>
        </div>
      </div>

      @if (actionError()) {
        <div class="alert alert-danger border-0 rounded-4 shadow-sm py-2 px-3 mb-3 small d-flex justify-content-between align-items-center">
          <span>{{ actionError() }}</span>
          <button type="button" class="btn-close btn-sm" (click)="actionError.set(null)"></button>
        </div>
      }

      <!-- SECTION 1: APPOINTMENTS SCHEDULE -->
      @if (activeSection() === 'appointments') {
        <!-- Quick Filter Pills -->
        <div class="d-flex flex-wrap gap-2 mb-4 pb-1">
          <button
            type="button"
            class="btn btn-sm rounded-pill px-3 text-nowrap-btn filter-pill"
            [ngClass]="activeFilter === 'ALL' ? 'btn-navy active-filter' : 'btn-light border text-navy'"
            (click)="filterBy('ALL')">
            All Sessions ({{ appointments().length }})
          </button>
          <button
            type="button"
            class="btn btn-sm rounded-pill px-3 text-nowrap-btn filter-pill"
            [ngClass]="activeFilter === 'CONFIRMED' ? 'btn-success text-white active-filter' : 'btn-light border text-navy'"
            (click)="filterBy('CONFIRMED')">
            Confirmed
          </button>
          <button
            type="button"
            class="btn btn-sm rounded-pill px-3 text-nowrap-btn filter-pill"
            [ngClass]="activeFilter === 'PENDING' ? 'btn-warning text-dark active-filter' : 'btn-light border text-navy'"
            (click)="filterBy('PENDING')">
            Pending
          </button>
          <button
            type="button"
            class="btn btn-sm rounded-pill px-3 text-nowrap-btn filter-pill"
            [ngClass]="activeFilter === 'COMPLETED' ? 'btn-secondary text-white active-filter' : 'btn-light border text-navy'"
            (click)="filterBy('COMPLETED')">
            Completed
          </button>
        </div>

        <!-- Appointments List -->
        @if (isLoadingAppointments()) {
          <div class="text-center py-5">
            <div class="spinner-border text-gold" role="status"></div>
            <div class="text-muted mt-2">Loading pitch schedule...</div>
          </div>
        } @else if (filteredList().length === 0) {
          <div class="vb-surface vb-empty-state">
            <div class="vb-empty-icon mb-3">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
            </div>
            <h5 class="fw-semibold text-navy mb-1">No pitch sessions found</h5>
            <p class="text-slate small mb-0">Explore startups in the directory and click "Request Pitch" to schedule a meeting with founders.</p>
          </div>
        } @else {
          <div class="row g-4">
            @for (apt of filteredList(); track apt.id) {
              <div class="col-lg-6">
                <div class="vb-surface p-4 h-100 border-start border-4"
                  [style.border-left-color]="isConfirmedStatus(apt.status) ? 'var(--vb-emerald)' : 'var(--vb-accent)'">

                  <div class="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
                    <div class="min-w-0 flex-grow-1">
                      <span class="badge bg-subtle text-navy border small mb-1 text-wrap text-start">{{ apt.meetingType || apt.appointmentType || 'PITCH_MEETING' }}</span>
                      <h5 class="fw-semibold text-navy mb-0 text-break">{{ apt.startupName || apt.title || getPartnerName(apt) }}</h5>
                      @if (apt.title && apt.startupName) {
                        <div class="small text-slate text-break">{{ apt.title }}</div>
                      }
                    </div>
                    <span class="badge rounded-pill px-3 py-1 small flex-shrink-0"
                      [ngClass]="getStatusBadge(apt.status)">
                      {{ apt.status }}
                    </span>
                  </div>

                  <div class="p-3 vb-subtle-card rounded-3 mb-3 small">
                    <div class="d-flex align-items-center gap-2 mb-2">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gold flex-shrink-0"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                      <strong class="text-navy font-mono">{{ (apt.scheduledTime || apt.startTime) | istDate:'datetime' }}</strong>
                      <span class="text-muted">({{ apt.durationMinutes || 45 }} mins)</span>
                    </div>
                    <div class="d-flex align-items-center gap-2">
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="flex-shrink-0 text-slate"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                      <span class="text-slate">Founder: <strong class="text-navy">{{ getPartnerName(apt) }}</strong></span>
                    </div>
                    @if (apt.notes) {
                      <div class="mt-2 text-slate fst-italic pt-2 border-top">
                        "{{ apt.notes }}"
                      </div>
                    }
                  </div>

                  <!-- Session Links & Actions -->
                  <div class="d-flex flex-wrap gap-2 mt-auto align-items-center">
                    <button
                      type="button"
                      class="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-1"
                      (click)="openConversationForAppointment(apt)">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                      <span>Message Founder</span>
                      @if (getUnreadCountForPartner(getPartnerId(apt)) > 0) {
                        <span class="badge rounded-pill bg-danger text-white font-mono" style="font-size: 0.62rem;">
                          {{ getUnreadCountForPartner(getPartnerId(apt)) }}
                        </span>
                      }
                    </button>

                    <button
                      type="button"
                      class="btn btn-outline-navy btn-sm"
                      (click)="selectedAppointmentDetails = apt">
                      Details
                    </button>

                    @if (isConfirmedStatus(apt.status) && apt.meetingLink) {
                      <a [href]="apt.meetingLink" target="_blank" rel="noopener noreferrer" class="btn btn-success btn-sm d-inline-flex align-items-center gap-1">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg>
                        Join Meet
                      </a>
                    }

                    @if (apt.status === 'REQUESTED' || apt.status === 'PENDING') {
                      <button type="button" class="btn btn-gold btn-sm rounded-pill px-3" (click)="confirmAppointment(apt.id)">
                        Confirm
                      </button>
                    }

                    @if (apt.status !== 'CANCELLED' && apt.status !== 'COMPLETED') {
                      <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-3 ms-auto" (click)="cancelAppointment(apt.id)">
                        Cancel
                      </button>
                    }
                  </div>

                </div>
              </div>
            }
          </div>
        }
      }

      <!-- SECTION 2: INTEGRATED MESSAGES / CONVERSATIONS -->
      @if (activeSection() === 'messages') {
        <div class="vb-surface overflow-hidden" style="min-height: 560px; height: calc(100vh - 250px); max-height: 760px;">
          <div class="row g-0 h-100">

            <!-- Left Panel: Conversations & Appointment Founders -->
            <div
              class="col-12 col-md-5 col-lg-4 border-end d-flex flex-column h-100"
              [class.d-none]="activePartnerId() && isMobileView()">

              <div class="p-3 border-bottom">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <h6 class="fw-semibold text-navy mb-0">Founder Conversations</h6>
                  @if (unreadTotal() > 0) {
                    <span class="badge bg-danger rounded-pill px-2 py-1 font-mono" style="font-size: 0.7rem;">
                      {{ unreadTotal() }} unread
                    </span>
                  }
                </div>
                <div class="input-group input-group-sm">
                  <span class="input-group-text bg-transparent border-end-0 text-muted px-3">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                  </span>
                  <input
                    type="text"
                    class="form-control border-start-0 ps-0"
                    placeholder="Search founder or startup..."
                    [(ngModel)]="conversationSearch" />
                </div>
              </div>

              <!-- Threads & Appointment Contacts List -->
              <div class="flex-grow-1 overflow-y-auto p-2 d-flex flex-column gap-2">
                @if (isLoadingConversations()) {
                  <div class="text-center py-5 text-muted">
                    <div class="spinner-border spinner-border-sm text-gold mb-2" role="status"></div>
                    <div class="small">Loading conversations...</div>
                  </div>
                } @else {
                  @for (c of filteredConversations(); track c.partnerId) {
                    <div
                      class="thread-card p-3 rounded-3 cursor-pointer transition-all border d-flex gap-3 align-items-start"
                      [class.active-thread]="activePartnerId() === c.partnerId"
                      [class.unread-thread]="c.unreadCount > 0"
                      (click)="selectThread(c.partnerId, c.partnerName, c.partnerStartupName)">

                      <div class="position-relative flex-shrink-0">
                        <div class="partner-avatar rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
                          [style.background]="getAvatarColor(c.partnerName)">
                          {{ getInitials(c.partnerName) }}
                        </div>
                        @if (c.unreadCount > 0) {
                          <span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger border border-white" style="font-size: 0.62rem;">
                            {{ c.unreadCount }}
                          </span>
                        }
                      </div>

                      <div class="flex-grow-1 min-w-0">
                        <div class="d-flex justify-content-between align-items-baseline gap-1 mb-1">
                          <h6 class="fw-bold text-navy mb-0 text-truncate small">{{ c.partnerName }}</h6>
                          @if (c.lastMessageTime) {
                            <span class="text-slate flex-shrink-0" style="font-size: 0.68rem;">
                              {{ c.lastMessageTime | istDate:'time' }}
                            </span>
                          }
                        </div>
                        @if (c.partnerStartupName) {
                          <div class="small text-gold fw-semibold text-truncate mb-1" style="font-size: 0.75rem;">
                            🏢 {{ c.partnerStartupName }}
                          </div>
                        }
                        <p class="small mb-0 text-truncate" [class.fw-bold]="c.unreadCount > 0" [class.text-navy]="c.unreadCount > 0" [class.text-slate]="c.unreadCount === 0">
                          {{ c.lastMessage }}
                        </p>
                      </div>
                    </div>
                  }

                  <!-- Appointment Founders without an existing thread yet -->
                  @if (appointmentContactsWithoutThread().length > 0) {
                    <div class="px-2 pt-2">
                      <div class="text-muted text-uppercase fw-semibold mb-2" style="font-size: 0.68rem; letter-spacing: 0.04em;">
                        From Your Appointments
                      </div>
                      <div class="d-flex flex-column gap-1">
                        @for (contact of appointmentContactsWithoutThread(); track contact.partnerId) {
                          <div
                            class="thread-card p-2 px-3 rounded-3 cursor-pointer transition-all border d-flex align-items-center justify-content-between gap-2"
                            [class.active-thread]="activePartnerId() === contact.partnerId"
                            (click)="openConversationForAppointment(contact.appointment)">
                            <div class="d-flex align-items-center gap-2 min-w-0">
                              <div class="partner-avatar-sm rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                                [style.background]="getAvatarColor(contact.partnerName)">
                                {{ getInitials(contact.partnerName) }}
                              </div>
                              <div class="min-w-0">
                                <div class="fw-semibold text-navy small text-truncate">{{ contact.partnerName }}</div>
                                <div class="text-muted text-truncate" style="font-size: 0.72rem;">
                                  {{ contact.startupName || 'Scheduled Session' }}
                                </div>
                              </div>
                            </div>
                            <span class="badge bg-light text-navy border rounded-pill" style="font-size: 0.65rem;">Start Chat</span>
                          </div>
                        }
                      </div>
                    </div>
                  }

                  @if (filteredConversations().length === 0 && appointmentContactsWithoutThread().length === 0) {
                    <div class="text-center py-5 px-3 my-auto text-muted">
                      <div class="fs-2 text-gold mb-2">💬</div>
                      <h6 class="fw-bold text-navy">No conversations yet</h6>
                      <p class="text-slate small mb-0">
                        Open a conversation directly from any scheduled appointment card to message a founder.
                      </p>
                    </div>
                  }
                }
              </div>
            </div>

            <!-- Right Panel: Active Message Pane -->
            <div
              class="col-12 col-md-7 col-lg-8 d-flex flex-column h-100"
              [class.d-none]="!activePartnerId() && isMobileView()">

              @if (!activePartnerId()) {
                <div class="text-center py-5 my-auto px-4 text-muted">
                  <div class="fs-1 text-gold mb-3">💬</div>
                  <h5 class="fw-bold text-navy mb-2">Founder Deal Room Communications</h5>
                  <p class="text-slate small mb-0" style="max-width: 420px; margin: 0 auto;">
                    Select a founder thread on the left or click "Message Founder" on any appointment to discuss pitch details, diligence questions, and scheduling.
                  </p>
                </div>
              } @else {
                <!-- Conversation Header -->
                <div class="d-flex flex-wrap justify-content-between align-items-center gap-2 p-3 border-bottom">
                  <div class="d-flex align-items-center gap-3 min-w-0">
                    <button type="button" class="btn btn-sm btn-outline-secondary d-md-none rounded-circle p-1 px-2" (click)="clearActiveThread()">
                      ←
                    </button>
                    <div class="partner-avatar rounded-circle d-flex align-items-center justify-content-center text-white fw-bold flex-shrink-0"
                      [style.background]="getAvatarColor(activePartnerName())">
                      {{ getInitials(activePartnerName()) }}
                    </div>
                    <div class="min-w-0">
                      <h6 class="fw-bold text-navy mb-0 text-truncate">{{ activePartnerName() }}</h6>
                      <div class="d-flex flex-wrap align-items-center gap-2 small">
                        @if (activePartnerStartup()) {
                          <span class="text-gold fw-semibold">🏢 {{ activePartnerStartup() }}</span>
                        }
                        @if (linkedAppointmentForActiveThread(); as linkedApt) {
                          <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-0" style="font-size: 0.66rem;">
                            📅 {{ (linkedApt.scheduledTime || linkedApt.startTime) | istDate:'date' }} • {{ linkedApt.status }}
                          </span>
                        }
                      </div>
                    </div>
                  </div>

                  @if (linkedAppointmentForActiveThread(); as linkedApt) {
                    <button
                      type="button"
                      class="btn btn-outline-secondary btn-sm rounded-pill px-3"
                      (click)="selectedAppointmentDetails = linkedApt">
                      View Appointment
                    </button>
                  }
                </div>

                <!-- Message History Feed -->
                <div #scrollContainer class="message-feed flex-grow-1 overflow-y-auto p-4 d-flex flex-column gap-3">
                  @if (isLoadingMessages()) {
                    <div class="text-center py-5 text-muted my-auto">
                      <div class="spinner-border spinner-border-sm text-gold mb-2" role="status"></div>
                      <div class="small">Loading message history...</div>
                    </div>
                  } @else if (messages().length === 0) {
                    <div class="text-center py-5 my-auto text-muted">
                      <div class="fs-2 text-gold mb-2">👋</div>
                      <h6 class="fw-bold text-navy">Start your conversation with {{ activePartnerName() }}</h6>
                      <p class="text-slate small mb-0">
                        Coordinate meeting agenda, request data room documents, or follow up on your pitch session.
                      </p>
                    </div>
                  } @else {
                    @for (msg of messages(); track msg.id) {
                      <div class="d-flex flex-column" [class.align-items-end]="isMyMessage(msg)" [class.align-items-start]="!isMyMessage(msg)">
                        <div class="small text-slate mb-1 px-1" style="font-size: 0.72rem;">
                          {{ isMyMessage(msg) ? 'You' : (msg.senderName || activePartnerName()) }} • {{ msg.createdAt | istDate:'datetime' }}
                        </div>

                        <div
                          class="p-3 rounded-4 shadow-sm"
                          [style.max-width]="'75%'"
                          [ngClass]="isMyMessage(msg) ? 'chat-bubble-me' : 'chat-bubble-partner'">
                          <div style="white-space: pre-wrap; word-break: break-word;">{{ msg.content }}</div>
                        </div>

                        @if (isMyMessage(msg)) {
                          <div class="px-2 mt-1 text-muted" style="font-size: 0.65rem;">
                            {{ msg.isRead ? '✓✓ Read' : '✓ Sent' }}
                          </div>
                        }
                      </div>
                    }
                  }
                </div>

                <!-- Message Input -->
                <div class="p-3 border-top">
                  @if (sendError()) {
                    <div class="alert alert-danger py-1 px-3 small rounded-3 mb-2 d-flex justify-content-between align-items-center">
                      <span>{{ sendError() }}</span>
                      <button type="button" class="btn-close small" (click)="sendError.set(null)"></button>
                    </div>
                  }

                  <form (ngSubmit)="sendMessage()" class="d-flex gap-2 align-items-center">
                    <input
                      type="text"
                      class="form-control rounded-pill px-3 py-2 bg-light border"
                      placeholder="Write a message to {{ activePartnerName() }}..."
                      [(ngModel)]="newMessageText"
                      name="messageInput"
                      [disabled]="isSendingMessage()"
                      autocomplete="off" />
                    <button
                      type="submit"
                      class="btn btn-gold rounded-pill px-4 py-2 fw-semibold flex-shrink-0"
                      [disabled]="!newMessageText.trim() || isSendingMessage()">
                      {{ isSendingMessage() ? 'Sending...' : 'Send ➤' }}
                    </button>
                  </form>
                </div>
              }

            </div>
          </div>
        </div>
      }

      <!-- Appointment Details Modal -->
      @if (selectedAppointmentDetails) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.6); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg rounded-4">
              <div class="modal-header border-bottom px-4 pt-4 pb-3">
                <div>
                  <span class="badge bg-light text-navy border small mb-1">{{ selectedAppointmentDetails.meetingType || selectedAppointmentDetails.appointmentType || 'PITCH_MEETING' }}</span>
                  <h5 class="modal-title fw-bold text-navy mb-0">{{ selectedAppointmentDetails.startupName || selectedAppointmentDetails.title || 'Founder Meeting' }}</h5>
                </div>
                <button type="button" class="btn-close" (click)="selectedAppointmentDetails = null"></button>
              </div>
              <div class="modal-body p-4 small">
                <div class="p-3 rounded-3 bg-light mb-3">
                  <div class="d-flex justify-content-between py-1 border-bottom border-light">
                    <span class="text-muted">Founder</span>
                    <strong class="text-navy">{{ getPartnerName(selectedAppointmentDetails) }}</strong>
                  </div>
                  <div class="d-flex justify-content-between py-1 border-bottom border-light">
                    <span class="text-muted">Scheduled (IST)</span>
                    <strong class="text-navy">{{ (selectedAppointmentDetails.scheduledTime || selectedAppointmentDetails.startTime) | istDate:'datetime' }}</strong>
                  </div>
                  <div class="d-flex justify-content-between py-1 border-bottom border-light">
                    <span class="text-muted">Duration</span>
                    <strong class="text-navy">{{ selectedAppointmentDetails.durationMinutes || 45 }} mins</strong>
                  </div>
                  <div class="d-flex justify-content-between pt-1">
                    <span class="text-muted">Status</span>
                    <span class="badge rounded-pill px-2 py-1" [ngClass]="getStatusBadge(selectedAppointmentDetails.status)">
                      {{ selectedAppointmentDetails.status }}
                    </span>
                  </div>
                </div>

                @if (selectedAppointmentDetails.notes) {
                  <div class="mb-3">
                    <div class="text-muted fw-semibold mb-1">Agenda / Notes</div>
                    <p class="text-slate mb-0">{{ selectedAppointmentDetails.notes }}</p>
                  </div>
                }
              </div>
              <div class="modal-footer border-top px-4 py-3 d-flex justify-content-between">
                <button
                  type="button"
                  class="btn btn-outline-navy rounded-pill px-3"
                  (click)="openConversationFromDetails(selectedAppointmentDetails)">
                  💬 Open Conversation
                </button>
                <div class="d-flex gap-2">
                  @if (isConfirmedStatus(selectedAppointmentDetails.status) && selectedAppointmentDetails.meetingLink) {
                    <a [href]="selectedAppointmentDetails.meetingLink" target="_blank" rel="noopener noreferrer" class="btn btn-success rounded-pill px-3">
                      🎥 Join Meet
                    </a>
                  }
                  <button type="button" class="btn btn-outline-secondary rounded-pill px-3" (click)="selectedAppointmentDetails = null">Close</button>
                </div>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    :host {
      display: block;
      width: 100%;
      max-width: 100%;
      min-width: 0;
    }

    .cursor-pointer { cursor: pointer; }
    .transition-all { transition: all 0.2s ease-in-out; }

    .partner-avatar {
      width: 42px;
      height: 42px;
      font-size: 0.95rem;
    }
    .partner-avatar-sm {
      width: 32px;
      height: 32px;
      font-size: 0.78rem;
    }

    .thread-card {
      background-color: transparent;
      border-color: var(--border-color) !important;
    }
    .thread-card:hover {
      background-color: var(--color-bg-secondary);
    }
    .thread-card.active-thread {
      background-color: rgba(16, 185, 129, 0.12) !important;
      border-color: #10B981 !important;
    }
    .thread-card.unread-thread {
      border-left: 3px solid var(--color-gold) !important;
    }

    .chat-bubble-me {
      background-color: #101D36;
      color: #FFFFFF;
      border-bottom-right-radius: 4px;
    }
    .chat-bubble-partner {
      background-color: #FFFFFF;
      color: #101D36;
      border: 1px solid var(--border-color);
      border-bottom-left-radius: 4px;
    }

    :host-context([data-theme="dark"]) .chat-bubble-me,
    :host-context(.dark-theme) .chat-bubble-me {
      background-color: #E9B85F;
      color: #101D36;
      font-weight: 500;
    }
    :host-context([data-theme="dark"]) .chat-bubble-partner,
    :host-context(.dark-theme) .chat-bubble-partner {
      background-color: #222E42;
      color: #F5F7FA;
      border-color: #344155;
    }
  `]
})
export class InvestorAppointmentsComponent implements OnInit, OnDestroy {
  private appointmentService = inject(AppointmentService);
  private messageService = inject(MessageService);
  private route = inject(ActivatedRoute);
  authService = inject(AuthService);

  @ViewChild('scrollContainer') private scrollContainer?: ElementRef<HTMLElement>;

  activeSection = signal<'appointments' | 'messages'>('appointments');

  appointments = signal<Appointment[]>([]);
  filteredList = signal<Appointment[]>([]);
  activeFilter = 'ALL';
  isLoadingAppointments = signal(true);
  selectedAppointmentDetails: Appointment | null = null;
  actionError = signal<string | null>(null);

  conversations = signal<ConversationSummary[]>([]);
  messages = signal<ChatMessage[]>([]);
  activePartnerId = signal<number | null>(null);
  activePartnerName = signal<string>('');
  activePartnerStartup = signal<string>('');
  activeAppointmentId = signal<number | null>(null);

  conversationSearch = '';
  newMessageText = '';
  isLoadingConversations = signal(true);
  isLoadingMessages = signal(false);
  isSendingMessage = signal(false);
  sendError = signal<string | null>(null);

  private pollSub?: Subscription;
  private wsSub?: Subscription;

  unreadTotal = computed(() =>
    this.conversations().reduce((acc, c) => acc + (c.unreadCount || 0), 0)
  );

  filteredConversations = computed(() => {
    const q = this.conversationSearch.trim().toLowerCase();
    if (!q) return this.conversations();
    return this.conversations().filter(c =>
      c.partnerName.toLowerCase().includes(q) ||
      (c.partnerStartupName && c.partnerStartupName.toLowerCase().includes(q)) ||
      (c.lastMessage && c.lastMessage.toLowerCase().includes(q))
    );
  });

  appointmentContactsWithoutThread = computed(() => {
    const existingIds = new Set(this.conversations().map(c => c.partnerId));
    const seen = new Set<number>();
    const contacts: Array<{ partnerId: number; partnerName: string; startupName?: string; appointment: Appointment }> = [];
    const q = this.conversationSearch.trim().toLowerCase();

    for (const apt of this.appointments()) {
      const pid = this.getPartnerId(apt);
      if (!pid || existingIds.has(pid) || seen.has(pid)) continue;
      seen.add(pid);
      const pName = this.getPartnerName(apt);
      if (q && !pName.toLowerCase().includes(q) && !(apt.startupName || '').toLowerCase().includes(q)) {
        continue;
      }
      contacts.push({
        partnerId: pid,
        partnerName: pName,
        startupName: apt.startupName,
        appointment: apt
      });
    }
    return contacts;
  });

  linkedAppointmentForActiveThread = computed(() => {
    const aptId = this.activeAppointmentId();
    if (aptId) {
      const exact = this.appointments().find(a => a.id === aptId);
      if (exact) return exact;
    }
    const partnerId = this.activePartnerId();
    if (!partnerId) return null;
    return this.appointments().find(a => this.getPartnerId(a) === partnerId) || null;
  });

  ngOnInit(): void {
    this.loadInitialData();

    this.route.queryParams.subscribe(params => {
      if (params['tab'] === 'messages') {
        this.activeSection.set('messages');
      } else if (params['tab'] === 'appointments') {
        this.activeSection.set('appointments');
      }

      if (params['partnerId']) {
        const pId = Number(params['partnerId']);
        if (pId) {
          this.activeSection.set('messages');
          this.selectThread(pId, params['partnerName'] || 'Founder', params['startupName'] || '');
        }
      }
    });

    // Listen for real-time incoming WebSocket messages
    this.wsSub = this.messageService.incomingMessages$.subscribe((incoming) => {
      const activeId = this.activePartnerId();
      if (activeId && (incoming.senderId === activeId || incoming.recipientId === activeId)) {
        if (!this.messages().some(m => m.id === incoming.id)) {
          this.messages.update(list => [...list, incoming]);
          this.scrollToBottom();
        }
        if (this.activeSection() === 'messages' && incoming.senderId === activeId) {
          this.messageService.markAsRead(activeId).subscribe();
        }
      }
      this.refreshConversations();
    });

    // Lightweight periodic sync for unread counts and fallback updates
    this.pollSub = interval(8000).subscribe(() => {
      this.pollUpdates();
    });
  }

  ngOnDestroy(): void {
    this.pollSub?.unsubscribe();
    this.wsSub?.unsubscribe();
  }

  loadInitialData(): void {
    this.isLoadingAppointments.set(true);
    this.isLoadingConversations.set(true);

    forkJoin({
      apts: this.appointmentService.getMyAppointments().pipe(catchError(() => of(null))),
      convs: this.messageService.getConversations().pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ apts, convs }) => {
        if (apts?.success && apts.data) {
          this.appointments.set(apts.data);
          this.filterBy(this.activeFilter);
        }
        this.isLoadingAppointments.set(false);

        if (convs?.success && convs.data) {
          this.conversations.set(convs.data);
          if (this.activeSection() === 'messages' && !this.activePartnerId() && convs.data.length > 0 && !this.isMobileView()) {
            const first = convs.data[0];
            this.selectThread(first.partnerId, first.partnerName, first.partnerStartupName);
          }
        }
        this.isLoadingConversations.set(false);
      },
      error: () => {
        this.isLoadingAppointments.set(false);
        this.isLoadingConversations.set(false);
      }
    });
  }

  loadAppointments(): void {
    this.appointmentService.getMyAppointments().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.appointments.set(res.data);
          this.filterBy(this.activeFilter);
        }
        this.isLoadingAppointments.set(false);
      },
      error: () => this.isLoadingAppointments.set(false)
    });
  }

  refreshConversations(): void {
    this.messageService.getConversations().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.conversations.set(res.data);
        }
      }
    });
  }

  switchSection(section: 'appointments' | 'messages'): void {
    this.activeSection.set(section);
    if (section === 'messages' && !this.activePartnerId() && !this.isMobileView()) {
      const convs = this.conversations();
      if (convs.length > 0) {
        this.selectThread(convs[0].partnerId, convs[0].partnerName, convs[0].partnerStartupName);
      }
    }
  }

  openConversationForAppointment(apt: Appointment): void {
    const partnerId = this.getPartnerId(apt);
    if (!partnerId) return;
    const partnerName = this.getPartnerName(apt);
    this.activeAppointmentId.set(apt.id);
    this.activeSection.set('messages');
    this.selectThread(partnerId, partnerName, apt.startupName);
  }

  openConversationFromDetails(apt: Appointment): void {
    this.selectedAppointmentDetails = null;
    this.openConversationForAppointment(apt);
  }

  selectThread(partnerId: number, partnerName: string, startupName?: string): void {
    this.activePartnerId.set(partnerId);
    this.activePartnerName.set(partnerName);
    if (startupName !== undefined) {
      this.activePartnerStartup.set(startupName || '');
    } else {
      const existing = this.conversations().find(c => c.partnerId === partnerId);
      this.activePartnerStartup.set(existing?.partnerStartupName || '');
    }
    this.sendError.set(null);
    this.isLoadingMessages.set(true);

    this.messageService.getConversation(partnerId).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.messages.set(res.data);
          this.scrollToBottom();
          this.conversations.update(list =>
            list.map(c => c.partnerId === partnerId ? { ...c, unreadCount: 0 } : c)
          );
        }
        this.isLoadingMessages.set(false);
      },
      error: () => {
        this.messages.set([]);
        this.isLoadingMessages.set(false);
      }
    });
  }

  clearActiveThread(): void {
    this.activePartnerId.set(null);
  }

  sendMessage(): void {
    const partnerId = this.activePartnerId();
    const content = this.newMessageText.trim();
    if (!partnerId || !content) return;

    this.isSendingMessage.set(true);
    this.sendError.set(null);

    this.messageService.sendMessage({
      recipientId: partnerId,
      content
    }).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.messages.update(list => [...list, res.data]);
          this.newMessageText = '';
          this.scrollToBottom();
          this.refreshConversations();
        }
        this.isSendingMessage.set(false);
      },
      error: (err) => {
        this.isSendingMessage.set(false);
        this.sendError.set(err.error?.message || 'Failed to send message. Please try again.');
      }
    });
  }

  private pollUpdates(): void {
    this.refreshConversations();
    const activeId = this.activePartnerId();
    if (activeId && this.activeSection() === 'messages') {
      this.messageService.getConversation(activeId).subscribe({
        next: (res) => {
          if (res.success && res.data && res.data.length !== this.messages().length) {
            this.messages.set(res.data);
            this.scrollToBottom();
          }
        }
      });
    }
  }

  getPartnerId(apt: Appointment): number {
    const myId = this.authService.currentUser()?.id;
    if (myId && apt.hostUserId === myId) {
      return apt.attendeeUserId || apt.requesterId || 0;
    }
    return apt.hostUserId || apt.recipientId || 0;
  }

  getPartnerName(apt: Appointment): string {
    const myId = this.authService.currentUser()?.id;
    if (myId && apt.hostUserId === myId) {
      return apt.attendeeName || apt.requesterName || 'Founder';
    }
    return apt.hostName || apt.recipientName || apt.requesterName || 'Founder';
  }

  getUnreadCountForPartner(partnerId: number): number {
    if (!partnerId) return 0;
    return this.conversations().find(c => c.partnerId === partnerId)?.unreadCount || 0;
  }

  filterBy(status: string): void {
    this.activeFilter = status;
    if (status === 'ALL') {
      this.filteredList.set(this.appointments());
    } else if (status === 'CONFIRMED') {
      this.filteredList.set(this.appointments().filter(a => a.status === 'CONFIRMED' || a.status === 'ACCEPTED'));
    } else if (status === 'PENDING') {
      this.filteredList.set(this.appointments().filter(a =>
        a.status === 'REQUESTED' || a.status === 'PENDING' || a.status === 'RESCHEDULED' || a.status === 'RESCHEDULE_REQUESTED'
      ));
    } else {
      this.filteredList.set(this.appointments().filter(a => a.status === status));
    }
  }

  isConfirmedStatus(status: string): boolean {
    return status === 'CONFIRMED' || status === 'ACCEPTED';
  }

  getStatusBadge(status: string): string {
    switch (status) {
      case 'CONFIRMED':
      case 'ACCEPTED':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'REQUESTED':
      case 'PENDING':
      case 'RESCHEDULED':
      case 'RESCHEDULE_REQUESTED':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      case 'COMPLETED':
        return 'bg-secondary-subtle text-secondary';
      default:
        return 'bg-danger-subtle text-danger border border-danger-subtle';
    }
  }

  confirmAppointment(id: number): void {
    this.actionError.set(null);
    this.appointmentService.confirmAppointment(id, 'https://meet.google.com/vb-' + Math.random().toString(36).substring(7)).subscribe({
      next: () => this.loadAppointments(),
      error: (err) => {
        this.actionError.set(err.error?.message || 'Could not confirm session.');
        this.loadAppointments();
      }
    });
  }

  cancelAppointment(id: number): void {
    this.actionError.set(null);
    this.appointmentService.cancelAppointment(id, 'Cancelled by investor').subscribe({
      next: () => this.loadAppointments(),
      error: (err) => {
        this.actionError.set(err.error?.message || 'Could not cancel session.');
        this.loadAppointments();
      }
    });
  }

  isMyMessage(msg: ChatMessage): boolean {
    return msg.senderId === this.authService.currentUser()?.id;
  }

  isMobileView(): boolean {
    return typeof window !== 'undefined' && window.innerWidth < 768;
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      if (this.scrollContainer?.nativeElement) {
        this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
      }
    }, 80);
  }

  getInitials(name: string): string {
    if (!name) return 'VB';
    return name.trim().split(/\s+/).map(n => n[0]).slice(0, 2).join('').toUpperCase();
  }

  getAvatarColor(name: string): string {
    const colors = ['#1E3A8A', '#0D9488', '#B45309', '#6D28D9', '#BE185D', '#047857'];
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }
}
