import { Component, OnDestroy, OnInit, computed, inject, signal, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { Subscription, forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AppointmentService } from '../../../core/services/appointment.service';
import { MessageService } from '../../../core/services/message.service';
import { AuthService } from '../../../core/services/auth.service';
import { Appointment, AppointmentStatus } from '../../../core/models/appointment.models';
import { ChatMessage, ConversationSummary } from '../../../core/models/message.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

type FounderAppointmentsTab = 'ALL' | 'UPCOMING' | 'PENDING' | 'COMPLETED' | 'MESSAGES';

@Component({
  selector: 'app-founder-appointments',
  standalone: true,
  imports: [CommonModule, FormsModule, IstDatePipe],
  template: `
    <div class="founder-appointments-page">
      <!-- Page Header -->
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Schedule &amp; Stakeholder Inbox</div>
          <h1 class="vb-page-title">Meetings &amp; Appointments</h1>
          <p class="vb-page-subtitle">
            Manage investor pitches, customer product demos, and direct stakeholder conversations
          </p>
        </div>

        <div class="vb-segmented flex-wrap" role="tablist">
          <button
            type="button"
            class="btn btn-sm"
            [class.active]="activeTab() === 'ALL'"
            (click)="switchTab('ALL')">
            All ({{ appointments().length }})
          </button>
          <button
            type="button"
            class="btn btn-sm"
            [class.active]="activeTab() === 'UPCOMING'"
            (click)="switchTab('UPCOMING')">
            Upcoming ({{ countStatus(['CONFIRMED', 'ACCEPTED', 'RESCHEDULED']) }})
          </button>
          <button
            type="button"
            class="btn btn-sm"
            [class.active]="activeTab() === 'PENDING'"
            (click)="switchTab('PENDING')">
            Pending ({{ countStatus(['REQUESTED', 'PENDING']) }})
          </button>
          <button
            type="button"
            class="btn btn-sm"
            [class.active]="activeTab() === 'COMPLETED'"
            (click)="switchTab('COMPLETED')">
            Completed ({{ countStatus(['COMPLETED']) }})
          </button>
          <button
            type="button"
            class="btn btn-sm d-inline-flex align-items-center gap-2"
            [class.active]="activeTab() === 'MESSAGES'"
            (click)="switchTab('MESSAGES')">
            <span>Messages</span>
            @if (unreadTotal() > 0) {
              <span class="badge rounded-pill bg-danger text-white" style="font-size: 0.65rem;">
                {{ unreadTotal() }}
              </span>
            }
          </button>
        </div>
      </div>

      @if (feedbackMessage()) {
        <div class="alert border-0 rounded-4 shadow-sm py-2 px-3 mb-3 small d-flex justify-content-between align-items-center"
             [ngClass]="feedbackMessage()!.type === 'error' ? 'alert-danger' : 'alert-success'">
          <span>{{ feedbackMessage()!.text }}</span>
          <button type="button" class="btn-close btn-sm" (click)="feedbackMessage.set(null)"></button>
        </div>
      }

      @if (activeTab() !== 'MESSAGES') {
        <!-- KPI Summary Cards -->
        <div class="row g-3 mb-4">
          <div class="col-md-3 col-6">
            <div class="vb-surface p-3">
              <span class="text-slate small fw-semibold">Total Sessions</span>
              <h3 class="fw-bold text-navy font-mono mb-0 mt-1">{{ appointments().length }}</h3>
              <span class="text-muted" style="font-size: 0.72rem;">Scheduled meetings</span>
            </div>
          </div>
          <div class="col-md-3 col-6">
            <div class="vb-surface p-3">
              <span class="text-slate small fw-semibold">Pending Approval</span>
              <h3 class="fw-bold text-warning-emphasis font-mono mb-0 mt-1">{{ countStatus(['REQUESTED', 'PENDING']) }}</h3>
              <span class="text-muted" style="font-size: 0.72rem;">Needs your action</span>
            </div>
          </div>
          <div class="col-md-3 col-6">
            <div class="vb-surface p-3">
              <span class="text-slate small fw-semibold">Confirmed / Upcoming</span>
              <h3 class="fw-bold text-success font-mono mb-0 mt-1">{{ countStatus(['CONFIRMED', 'ACCEPTED', 'RESCHEDULED']) }}</h3>
              <span class="text-muted" style="font-size: 0.72rem;">Active sessions</span>
            </div>
          </div>
          <div class="col-md-3 col-6">
            <div class="vb-surface p-3">
              <span class="text-slate small fw-semibold">Completed</span>
              <h3 class="fw-bold text-primary font-mono mb-0 mt-1">{{ countStatus(['COMPLETED']) }}</h3>
              <span class="text-muted" style="font-size: 0.72rem;">Past pitch meetings</span>
            </div>
          </div>
        </div>

        <!-- Appointments List Table -->
        <div class="vb-surface p-4">
          <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3">
            <h5 class="fw-semibold text-navy mb-0">{{ tabHeading() }}</h5>
            <input
              type="text"
              class="form-control form-control-sm px-3"
              style="max-width: 240px;"
              placeholder="Search participant or startup..."
              [(ngModel)]="appointmentSearch" />
          </div>

          @if (isLoading()) {
            <div class="py-3">
              @for (i of [1,2,3]; track i) {
                <div class="vb-skeleton mb-2" style="height: 50px;"></div>
              }
            </div>
          } @else if (filteredAppointments().length === 0) {
            <div class="vb-empty-state border-0">
              <div class="vb-empty-icon mb-2">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
              </div>
              <h5 class="fw-semibold text-navy mb-1">No appointments in this view</h5>
              <p class="text-slate small mb-0">Meeting requests from investors and enterprise customers will appear here.</p>
            </div>
          } @else {
            <div class="table-responsive" style="overflow: visible !important; min-height: 220px;">
              <table class="table vb-table table-hover align-middle mb-0 small" style="min-width: 820px;">
                <thead class="table-light">
                  <tr>
                    <th>Participant</th>
                    <th>Purpose / Topic</th>
                    <th>Date &amp; Time (IST)</th>
                    <th>Meeting Type</th>
                    <th>Meeting Link</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (apt of filteredAppointments(); track apt.id) {
                    <tr>
                      <td>
                        <div class="d-flex align-items-center gap-2">
                          <div class="avatar-circle d-flex align-items-center justify-content-center fw-bold text-navy flex-shrink-0">
                            {{ getPartnerName(apt).slice(0, 2).toUpperCase() }}
                          </div>
                          <div>
                            <div class="fw-bold text-navy">{{ getPartnerName(apt) }}</div>
                            <div class="text-muted" style="font-size: 0.72rem;">{{ getPartnerEmail(apt) }} ({{ getPartnerRole(apt) }})</div>
                          </div>
                        </div>
                      </td>
                      <td>
                        <div class="fw-semibold text-navy">{{ apt.title || (apt.startupName ? apt.startupName + ' Discussion' : 'Pitch Meeting') }}</div>
                        @if (apt.startupName) {
                          <div class="text-gold small" style="font-size: 0.72rem;">{{ apt.startupName }}</div>
                        }
                        @if (apt.notes) {
                          <div class="text-muted text-truncate" style="max-width: 200px; font-size: 0.72rem;">{{ apt.notes }}</div>
                        }
                      </td>
                      <td>
                        <span class="text-slate">{{ (apt.scheduledTime || apt.startTime) | istDate:'datetime' }}</span>
                        <small class="d-block text-muted" style="font-size: 0.7rem;">{{ apt.durationMinutes || 30 }} mins</small>
                      </td>
                      <td>
                        <span class="badge bg-light text-navy border font-monospace">
                          {{ (apt.meetingType || apt.appointmentType) === 'PRODUCT_DEMO' ? 'Product Demo' : ((apt.meetingType || apt.appointmentType) === 'MENTORSHIP' ? 'Mentorship' : 'Online Pitch') }}
                        </span>
                      </td>
                      <td>
                        @if (apt.meetingLink) {
                          <a [href]="apt.meetingLink" target="_blank" rel="noopener noreferrer" class="btn btn-sm btn-outline-primary py-0 px-2 rounded-pill">Join Meet ↗</a>
                        } @else {
                          <span class="text-muted small">Not Generated</span>
                        }
                      </td>
                      <td>
                        <span class="status-badge" [ngClass]="getStatusBadgeClass(apt.status)">
                          {{ getStatusLabel(apt.status) }}
                        </span>
                      </td>
                      <td class="position-relative">
                        <div class="d-inline-flex align-items-center gap-1">
                          <button
                            type="button"
                            class="btn btn-sm btn-outline-navy px-2 py-1 d-inline-flex align-items-center gap-1"
                            title="Open conversation with participant"
                            (click)="openConversationForAppointment(apt)">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                            Chat
                          </button>

                          <div class="dropdown">
                            <button
                              class="btn btn-sm btn-outline-navy px-3 dropdown-toggle"
                              type="button"
                              (click)="toggleDropdown(apt.id, $event)"
                              [class.show]="activeDropdownAptId() === apt.id"
                              aria-expanded="false">
                              Manage
                            </button>
                            @if (activeDropdownAptId() === apt.id) {
                              <ul
                                class="dropdown-menu dropdown-menu-end shadow-lg border rounded-3 p-1 small show"
                                style="position: absolute; right: 0; top: 100%; z-index: 1060; min-width: 185px; margin-top: 4px;">
                                <li><button class="dropdown-item py-2 rounded-2" (click)="appointmentDetails = apt; closeDropdown()">View Details</button></li>
                                <li><button class="dropdown-item py-2 rounded-2" (click)="openConversationForAppointment(apt); closeDropdown()">Open Conversation</button></li>
                                @if (apt.status === 'REQUESTED' || apt.status === 'PENDING') {
                                  <li><button class="dropdown-item text-success py-2 rounded-2" (click)="openConfirmModal(apt); closeDropdown()">✓ Accept Session</button></li>
                                  <li><button class="dropdown-item text-danger py-2 rounded-2" (click)="rejectMeeting(apt.id); closeDropdown()">✕ Reject Session</button></li>
                                }
                                <li><button class="dropdown-item text-primary py-2 rounded-2" (click)="openRescheduleModal(apt); closeDropdown()">Reschedule</button></li>
                                @if (apt.status !== 'CANCELLED' && apt.status !== 'COMPLETED') {
                                  <li><button class="dropdown-item text-muted py-2 rounded-2" (click)="cancelMeeting(apt.id); closeDropdown()">Cancel</button></li>
                                  <li><button class="dropdown-item text-navy py-2 rounded-2" (click)="completeMeeting(apt.id); closeDropdown()">Mark Completed</button></li>
                                }
                              </ul>
                            }
                          </div>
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
        <!-- INTEGRATED MESSAGES / CONVERSATIONS VIEW -->
        <div class="vb-surface overflow-hidden" style="min-height: 580px;">
          <div class="row g-0" style="min-height: 580px;">
            <!-- Left Panel: Conversations List -->
            <div class="col-md-4 border-end d-flex flex-column threads-pane">
              <div class="p-3 border-bottom">
                <div class="d-flex justify-content-between align-items-center mb-2">
                  <h6 class="fw-bold text-navy mb-0">Stakeholder Threads</h6>
                  <span class="badge bg-gold-subtle border rounded-pill">{{ filteredThreads().length }}</span>
                </div>
                <input
                  type="text"
                  class="form-control form-control-sm rounded-pill px-3"
                  placeholder="Search investor, customer, startup..."
                  [(ngModel)]="threadSearch" />
              </div>

              <div class="flex-grow-1 overflow-y-auto p-2">
                @if (isLoadingThreads()) {
                  <div class="text-center py-5">
                    <div class="spinner-border spinner-border-sm text-gold" role="status"></div>
                  </div>
                } @else if (filteredThreads().length === 0) {
                  <div class="text-center py-5 px-3 text-slate small">
                    <div class="vb-empty-icon mx-auto mb-2">
                      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                    </div>
                    <p class="mb-2">No conversations yet.</p>
                    <p class="text-muted mb-0">Click <strong>Chat</strong> on any appointment to start a direct conversation.</p>
                  </div>
                } @else {
                  <div class="d-flex flex-column gap-1">
                    @for (c of filteredThreads(); track c.partnerId) {
                      <button
                        type="button"
                        class="btn text-start p-3 rounded-3 border thread-card transition-all w-100"
                        [class.active-thread]="selectedPartnerId() === c.partnerId"
                        (click)="selectConversation(c)">
                        <div class="d-flex align-items-center gap-2">
                          <div class="partner-avatar flex-shrink-0 d-flex align-items-center justify-content-center fw-bold text-navy rounded-circle">
                            {{ (c.partnerName || 'VB').slice(0, 2).toUpperCase() }}
                          </div>
                          <div class="flex-grow-1 min-w-0">
                            <div class="d-flex justify-content-between align-items-center">
                              <span class="fw-bold text-navy small text-truncate">{{ c.partnerName }}</span>
                              <span class="text-muted flex-shrink-0 ms-1" style="font-size: 0.68rem;">
                                {{ c.lastMessageTime ? (c.lastMessageTime | istDate:'datetime') : '' }}
                              </span>
                            </div>
                            <div class="text-muted text-truncate" style="font-size: 0.72rem;">
                              {{ c.partnerRole?.replace('ROLE_', '') || 'Partner' }}{{ c.partnerStartupName ? ' • ' + c.partnerStartupName : '' }}
                            </div>
                            <div class="d-flex justify-content-between align-items-center mt-1">
                              <span class="text-slate small text-truncate">{{ c.lastMessage || 'Start conversation...' }}</span>
                              @if (c.unreadCount > 0) {
                                <span class="badge rounded-pill bg-danger text-white ms-1 flex-shrink-0" style="font-size: 0.65rem;">
                                  {{ c.unreadCount }}
                                </span>
                              }
                            </div>
                          </div>
                        </div>
                      </button>
                    }
                  </div>
                }
              </div>
            </div>

            <!-- Right Panel: Active Thread Messages -->
            <div class="col-md-8 d-flex flex-column">
              @if (!selectedPartnerId()) {
                <div class="vb-empty-state my-auto border-0 p-5">
                  <div class="vb-empty-icon mb-2">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                  </div>
                  <h5 class="fw-semibold text-navy mb-1">Select a Conversation</h5>
                  <p class="small text-slate mb-0" style="max-width: 340px;">
                    Choose an investor or enterprise customer thread from the left, or click Chat on any appointment.
                  </p>
                </div>
              } @else {
                <div class="p-3 border-bottom d-flex justify-content-between align-items-center">
                  <div class="d-flex align-items-center gap-2">
                    <div class="partner-avatar flex-shrink-0 d-flex align-items-center justify-content-center fw-bold text-navy rounded-circle">
                      {{ activePartnerName().slice(0, 2).toUpperCase() }}
                    </div>
                    <div>
                      <h6 class="fw-semibold text-navy mb-0">{{ activePartnerName() }}</h6>
                      <small class="text-slate">{{ activePartnerMeta() }}</small>
                    </div>
                  </div>
                  <button type="button" class="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-1" (click)="refreshSelectedThread()">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 4 23 10 17 10"></polyline><path d="M20.49 15a9 9 0 1 1-2.12-9.36L23 10"></path></svg>
                    Sync
                  </button>
                </div>

                <div class="flex-grow-1 overflow-y-auto p-3 d-flex flex-column gap-2 chat-messages-body" style="max-height: 430px;">
                  @if (isLoadingMessages()) {
                    <div class="text-center py-5">
                      <div class="spinner-border spinner-border-sm text-gold" role="status"></div>
                    </div>
                  } @else if (activeMessages().length === 0) {
                    <div class="text-center py-5 text-slate small">
                      No messages exchanged yet. Send a message below to kick off the conversation with {{ activePartnerName() }}.
                    </div>
                  } @else {
                    @for (m of activeMessages(); track m.id) {
                      <div class="d-flex flex-column" [ngClass]="m.senderId === currentUserId() ? 'align-items-end' : 'align-items-start'">
                        <div class="message-bubble p-3 rounded-4 small" [ngClass]="m.senderId === currentUserId() ? 'msg-outgoing' : 'msg-incoming'">
                          <div style="white-space: pre-wrap;">{{ m.content }}</div>
                          <div class="text-end mt-1 opacity-75" style="font-size: 0.66rem;">
                            {{ m.createdAt | istDate:'datetime' }}
                          </div>
                        </div>
                      </div>
                    }
                  }
                </div>

                <div class="p-3 border-top">
                  @if (sendError()) {
                    <div class="alert alert-danger py-1 px-3 small rounded-3 mb-2">{{ sendError() }}</div>
                  }
                  <form (ngSubmit)="sendMessage()" class="d-flex gap-2 align-items-center">
                    <input
                      type="text"
                      class="form-control rounded-pill px-3 py-2"
                      placeholder="Write a message to {{ activePartnerName() }}..."
                      [(ngModel)]="newMessageText"
                      name="founderMsgInput"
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
      @if (appointmentDetails) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 540px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-navy mb-0">{{ appointmentDetails.title || appointmentDetails.startupName || 'Appointment Details' }}</h5>
              <button class="btn-close" (click)="appointmentDetails = null"></button>
            </div>
            <div class="small mb-3 p-3 rounded-3 bg-light">
              <div class="mb-1"><strong>Participant:</strong> {{ getPartnerName(appointmentDetails) }} ({{ getPartnerEmail(appointmentDetails) }})</div>
              <div class="mb-1"><strong>Startup:</strong> {{ appointmentDetails.startupName || 'VentureBridge Venture' }}</div>
              <div class="mb-1"><strong>Scheduled (IST):</strong> {{ (appointmentDetails.scheduledTime || appointmentDetails.startTime) | istDate:'datetime' }}</div>
              <div><strong>Status:</strong> {{ getStatusLabel(appointmentDetails.status) }}</div>
              @if (appointmentDetails.notes) {
                <div class="mt-2 pt-2 border-top text-slate">{{ appointmentDetails.notes }}</div>
              }
            </div>
            <div class="d-flex justify-content-between gap-2">
              <button type="button" class="btn btn-outline-navy rounded-pill px-3" (click)="openConversationForAppointment(appointmentDetails); appointmentDetails = null">
                💬 Open Conversation
              </button>
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="appointmentDetails = null">Close</button>
            </div>
          </div>
        </div>
      }

      <!-- Accept / Confirm Meeting Modal -->
      @if (selectedAppointment) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-navy mb-0">Confirm Pitch Session</h5>
              <button class="btn-close" (click)="selectedAppointment = null"></button>
            </div>

            <p class="text-slate small mb-3">
              Confirm session with <strong>{{ getPartnerName(selectedAppointment) }}</strong> ({{ getPartnerEmail(selectedAppointment) }}).
            </p>

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Video Conference URL (Google Meet / Zoom)</label>
              <input type="url" class="form-control" [(ngModel)]="meetingUrl" placeholder="https://meet.google.com/vb-pitch-demo" />
            </div>

            <div class="d-flex justify-content-end gap-2">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="selectedAppointment = null">Cancel</button>
              <button type="button" class="btn btn-gold py-2 px-4" (click)="confirmMeeting()">Confirm &amp; Send Invite</button>
            </div>
          </div>
        </div>
      }

      <!-- Reschedule Modal -->
      @if (appointmentToReschedule) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-navy mb-0">Reschedule Session</h5>
              <button class="btn-close" (click)="appointmentToReschedule = null"></button>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">New Date &amp; Time (IST)</label>
              <input type="datetime-local" class="form-control" [(ngModel)]="rescheduleDateTime" />
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Reason for Rescheduling (Optional)</label>
              <textarea class="form-control" rows="2" [(ngModel)]="rescheduleReason" placeholder="Conflict with board meeting..."></textarea>
            </div>

            <div class="d-flex justify-content-end gap-2">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="appointmentToReschedule = null">Cancel</button>
              <button type="button" class="btn btn-gold py-2 px-4" (click)="executeReschedule()">Confirm Reschedule</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .avatar-circle,
    .partner-avatar {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background-color: var(--color-bg-secondary);
      border: 1px solid var(--border-color);
      font-size: 0.76rem;
    }
    .threads-pane {
      background-color: var(--color-bg-subtle);
      border-color: var(--border-color) !important;
    }
    .thread-card {
      background-color: transparent;
      border-color: transparent !important;
    }
    .thread-card:hover {
      background-color: var(--color-card-primary);
      border-color: var(--border-color) !important;
    }
    .thread-card.active-thread {
      background-color: rgba(197, 138, 40, 0.14);
      border-color: var(--color-gold) !important;
    }
    .message-bubble {
      max-width: 76%;
    }
    .msg-outgoing {
      background: var(--gradient-gold);
      color: #ffffff;
    }
    .msg-incoming {
      background-color: var(--color-bg-secondary);
      color: var(--color-text-primary);
      border: 1px solid var(--border-color);
    }
  `]
})
export class FounderAppointmentsComponent implements OnInit, OnDestroy {
  private appointmentService = inject(AppointmentService);
  private messageService = inject(MessageService);
  private authService = inject(AuthService);
  private route = inject(ActivatedRoute);

  activeTab = signal<FounderAppointmentsTab>('ALL');
  appointments = signal<Appointment[]>([]);
  isLoading = signal(true);
  appointmentSearch = '';
  activeDropdownAptId = signal<number | null>(null);
  feedbackMessage = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  appointmentDetails: Appointment | null = null;
  selectedAppointment: Appointment | null = null;
  appointmentToReschedule: Appointment | null = null;
  meetingUrl = 'https://meet.google.com/vb-pitch-meeting';
  rescheduleDateTime = '';
  rescheduleReason = '';

  // Messages state
  conversations = signal<ConversationSummary[]>([]);
  isLoadingThreads = signal(false);
  isLoadingMessages = signal(false);
  selectedPartnerId = signal<number | null>(null);
  activePartnerName = signal<string>('');
  activePartnerMeta = signal<string>('');
  activeMessages = signal<ChatMessage[]>([]);
  threadSearch = '';
  newMessageText = '';
  isSendingMessage = signal(false);
  sendError = signal<string | null>(null);

  private wsSub: Subscription | null = null;
  private pendingPartnerIdFromRoute: number | null = null;

  currentUserId = computed(() => this.authService.currentUser()?.id || 0);
  unreadTotal = computed(() => this.conversations().reduce((sum, c) => sum + (c.unreadCount || 0), 0));

  filteredAppointments = computed(() => {
    const q = this.appointmentSearch.trim().toLowerCase();
    const tab = this.activeTab();
    return this.appointments().filter(a => {
      if (tab === 'UPCOMING' && !['CONFIRMED', 'ACCEPTED', 'RESCHEDULED'].includes(a.status)) return false;
      if (tab === 'PENDING' && !['REQUESTED', 'PENDING'].includes(a.status)) return false;
      if (tab === 'COMPLETED' && a.status !== 'COMPLETED') return false;
      if (!q) return true;
      return (
        this.getPartnerName(a).toLowerCase().includes(q) ||
        (a.startupName || '').toLowerCase().includes(q) ||
        (a.title || '').toLowerCase().includes(q)
      );
    });
  });

  filteredThreads = computed(() => {
    const q = this.threadSearch.trim().toLowerCase();
    return this.conversations().filter(c =>
      !q ||
      (c.partnerName || '').toLowerCase().includes(q) ||
      (c.partnerStartupName || '').toLowerCase().includes(q) ||
      (c.lastMessage || '').toLowerCase().includes(q)
    );
  });

  @HostListener('document:click')
  onDocumentClick(): void {
    this.closeDropdown();
  }

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['tab'] === 'messages') {
        this.activeTab.set('MESSAGES');
      }
      if (params['partnerId']) {
        this.pendingPartnerIdFromRoute = Number(params['partnerId']);
      }
    });

    this.wsSub = this.messageService.incomingMessages$.subscribe(msg => {
      if (this.selectedPartnerId() && (msg.senderId === this.selectedPartnerId() || msg.recipientId === this.selectedPartnerId())) {
        this.activeMessages.update(list => list.some(x => x.id === msg.id) ? list : [...list, msg]);
        if (msg.senderId === this.selectedPartnerId()) {
          this.messageService.markAsRead(msg.senderId).subscribe();
        }
      }
      this.loadConversations();
    });

    this.loadData();
  }

  ngOnDestroy(): void {
    this.wsSub?.unsubscribe();
  }

  switchTab(tab: FounderAppointmentsTab): void {
    this.activeTab.set(tab);
    if (tab === 'MESSAGES') {
      this.loadConversations();
    }
  }

  tabHeading(): string {
    switch (this.activeTab()) {
      case 'UPCOMING': return 'Upcoming Confirmed Sessions';
      case 'PENDING': return 'Pending Meeting Requests';
      case 'COMPLETED': return 'Completed Meetings';
      default: return 'All Scheduled Engagements';
    }
  }

  loadData(): void {
    this.isLoading.set(true);
    this.isLoadingThreads.set(true);
    forkJoin({
      apts: this.appointmentService.getMyAppointments().pipe(catchError(() => of(null))),
      convs: this.messageService.getConversations().pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ apts, convs }) => {
        this.isLoading.set(false);
        this.isLoadingThreads.set(false);
        if (apts?.success && apts.data) {
          this.appointments.set(apts.data);
        }
        if (convs?.success && convs.data) {
          this.conversations.set(convs.data);
          if (this.pendingPartnerIdFromRoute) {
            const match = convs.data.find(c => c.partnerId === this.pendingPartnerIdFromRoute);
            if (match) {
              this.selectConversation(match);
            }
            this.pendingPartnerIdFromRoute = null;
          } else if (this.activeTab() === 'MESSAGES' && !this.selectedPartnerId() && convs.data.length > 0) {
            this.selectConversation(convs.data[0]);
          }
        }
      },
      error: () => {
        this.isLoading.set(false);
        this.isLoadingThreads.set(false);
      }
    });
  }

  loadConversations(): void {
    this.messageService.getConversations().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.conversations.set(res.data);
        }
      }
    });
  }

  getPartnerId(apt: Appointment): number {
    const me = this.currentUserId();
    if (apt.attendeeUserId && apt.attendeeUserId !== me) return apt.attendeeUserId;
    if (apt.requesterId && apt.requesterId !== me) return apt.requesterId;
    if (apt.hostUserId && apt.hostUserId !== me) return apt.hostUserId;
    return apt.recipientId;
  }

  getPartnerName(apt: Appointment): string {
    const me = this.currentUserId();
    if (apt.attendeeUserId && apt.attendeeUserId !== me) return apt.attendeeName || apt.requesterName || 'Partner';
    if (apt.requesterId && apt.requesterId !== me) return apt.requesterName || 'Partner';
    return apt.hostName || apt.recipientName || apt.requesterName || 'Partner';
  }

  getPartnerEmail(apt: Appointment): string {
    const me = this.currentUserId();
    if (apt.attendeeUserId && apt.attendeeUserId !== me) return apt.attendeeEmail || apt.requesterEmail || '';
    if (apt.requesterId && apt.requesterId !== me) return apt.requesterEmail || '';
    return apt.hostEmail || apt.recipientEmail || apt.requesterEmail || '';
  }

  getPartnerRole(apt: Appointment): string {
    const me = this.currentUserId();
    const raw = (apt.attendeeUserId && apt.attendeeUserId !== me)
      ? (apt.attendeeRole || apt.requesterRole)
      : (apt.hostRole || apt.requesterRole);
    return (raw || 'Participant').replace('ROLE_', '');
  }

  openConversationForAppointment(apt: Appointment): void {
    const partnerId = this.getPartnerId(apt);
    const partnerName = this.getPartnerName(apt);
    const partnerRole = this.getPartnerRole(apt);
    if (!partnerId) return;

    this.activeTab.set('MESSAGES');
    const existing = this.conversations().find(c => c.partnerId === partnerId);
    if (existing) {
      this.selectConversation(existing);
    } else {
      const virtualThread: ConversationSummary = {
        partnerId,
        partnerName,
        partnerEmail: this.getPartnerEmail(apt),
        partnerRole,
        partnerStartupName: apt.startupName,
        lastMessage: '',
        lastMessageTime: '',
        unreadCount: 0
      };
      this.conversations.update(list => [virtualThread, ...list]);
      this.selectConversation(virtualThread);
    }
  }

  selectConversation(c: ConversationSummary): void {
    this.selectedPartnerId.set(c.partnerId);
    this.activePartnerName.set(c.partnerName || 'Partner');
    this.activePartnerMeta.set(
      `${(c.partnerRole || 'Partner').replace('ROLE_', '')}${c.partnerStartupName ? ' • ' + c.partnerStartupName : ''}`
    );
    this.sendError.set(null);
    this.refreshSelectedThread();
  }

  refreshSelectedThread(): void {
    const partnerId = this.selectedPartnerId();
    if (!partnerId) return;
    this.isLoadingMessages.set(true);
    this.messageService.getConversation(partnerId).subscribe({
      next: (res) => {
        this.isLoadingMessages.set(false);
        if (res.success && res.data) {
          this.activeMessages.set(res.data);
          this.conversations.update(list =>
            list.map(c => c.partnerId === partnerId ? { ...c, unreadCount: 0 } : c)
          );
        }
      },
      error: () => this.isLoadingMessages.set(false)
    });
  }

  sendMessage(): void {
    const partnerId = this.selectedPartnerId();
    const content = this.newMessageText.trim();
    if (!partnerId || !content) return;

    this.isSendingMessage.set(true);
    this.sendError.set(null);
    this.messageService.sendMessage({ recipientId: partnerId, content }).subscribe({
      next: (res) => {
        this.isSendingMessage.set(false);
        if (res.success && res.data) {
          this.activeMessages.update(list => [...list, res.data]);
          this.newMessageText = '';
          this.loadConversations();
        }
      },
      error: (err) => {
        this.isSendingMessage.set(false);
        this.sendError.set(err?.error?.message || 'Unable to send message.');
      }
    });
  }

  toggleDropdown(aptId: number, event: MouseEvent): void {
    event.stopPropagation();
    this.activeDropdownAptId.update(current => current === aptId ? null : aptId);
  }

  closeDropdown(): void {
    this.activeDropdownAptId.set(null);
  }

  countStatus(statuses: string[]): number {
    return this.appointments().filter(a => statuses.includes(a.status)).length;
  }

  getStatusBadgeClass(status: AppointmentStatus): string {
    switch (status) {
      case 'CONFIRMED':
      case 'ACCEPTED': return 'status-accepted';
      case 'REQUESTED':
      case 'PENDING': return 'status-pending';
      case 'RESCHEDULED': return 'status-rescheduled';
      case 'COMPLETED': return 'status-completed';
      case 'CANCELLED':
      case 'REJECTED': return 'status-cancelled';
      default: return 'status-pending';
    }
  }

  getStatusLabel(status: AppointmentStatus): string {
    switch (status) {
      case 'CONFIRMED':
      case 'ACCEPTED': return 'Confirmed';
      case 'REQUESTED':
      case 'PENDING': return 'Requested';
      case 'RESCHEDULED': return 'Rescheduled';
      case 'COMPLETED': return 'Completed';
      case 'CANCELLED': return 'Cancelled';
      default: return status;
    }
  }

  openConfirmModal(apt: Appointment): void {
    this.selectedAppointment = apt;
    this.meetingUrl = apt.meetingLink || 'https://meet.google.com/vb-pitch-' + apt.id;
  }

  confirmMeeting(): void {
    if (!this.selectedAppointment) return;
    const aptId = this.selectedAppointment.id;
    this.appointmentService.confirmAppointment(aptId, this.meetingUrl).subscribe({
      next: () => {
        this.selectedAppointment = null;
        this.feedbackMessage.set({ type: 'success', text: 'Appointment confirmed and participant notified.' });
        this.loadData();
      },
      error: (err) => {
        this.feedbackMessage.set({ type: 'error', text: err?.error?.message || 'Failed to confirm appointment.' });
      }
    });
  }

  rejectMeeting(id: number): void {
    this.appointmentService.cancelAppointment(id, 'Declined by founder').subscribe({
      next: () => {
        this.feedbackMessage.set({ type: 'success', text: 'Session request declined.' });
        this.loadData();
      },
      error: (err) => {
        this.feedbackMessage.set({ type: 'error', text: err?.error?.message || 'Failed to decline session.' });
      }
    });
  }

  openRescheduleModal(apt: Appointment): void {
    this.appointmentToReschedule = apt;
    const nextWeek = new Date(Date.now() + 86400000 * 3);
    nextWeek.setHours(16, 0, 0, 0);
    this.rescheduleDateTime = nextWeek.toISOString().slice(0, 16);
    this.rescheduleReason = '';
  }

  executeReschedule(): void {
    if (!this.appointmentToReschedule || !this.rescheduleDateTime) return;
    const aptId = this.appointmentToReschedule.id;
    const newTime = new Date(this.rescheduleDateTime).toISOString();
    this.appointments.update(list => list.map(a => a.id === aptId ? { ...a, scheduledTime: newTime, status: 'RESCHEDULED', notes: this.rescheduleReason || a.notes } : a));
    this.appointmentToReschedule = null;
  }

  cancelMeeting(id: number): void {
    if (!confirm('Are you sure you want to cancel this meeting session?')) return;
    this.appointmentService.cancelAppointment(id, 'Cancelled by founder').subscribe({
      next: () => {
        this.feedbackMessage.set({ type: 'success', text: 'Appointment cancelled.' });
        this.loadData();
      },
      error: (err) => {
        this.feedbackMessage.set({ type: 'error', text: err?.error?.message || 'Failed to cancel appointment.' });
      }
    });
  }

  completeMeeting(id: number): void {
    this.appointments.update(list => list.map(a => a.id === id ? { ...a, status: 'COMPLETED' } : a));
  }
}
