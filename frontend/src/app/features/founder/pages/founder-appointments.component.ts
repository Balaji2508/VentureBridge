import { Component, Input, OnInit, computed, inject, signal, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { catchError } from 'rxjs/operators';
import { of } from 'rxjs';
import { AppointmentService } from '../../../core/services/appointment.service';
import { AuthService } from '../../../core/services/auth.service';
import { Appointment, AppointmentStatus } from '../../../core/models/appointment.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

type FounderMeetingsTab = 'ALL' | 'UPCOMING' | 'PENDING' | 'COMPLETED';

@Component({
  selector: 'app-founder-appointments',
  standalone: true,
  imports: [CommonModule, FormsModule, IstDatePipe],
  template: `
    <div class="founder-appointments-page">
      @if (!embedded) {
        <div class="vb-page-header">
          <div>
            <div class="vb-eyebrow">Meeting Schedule</div>
            <h1 class="vb-page-title">Meetings</h1>
            <p class="vb-page-subtitle">
              Manage incoming investor pitch sessions and customer product demos in IST
            </p>
          </div>
        </div>
      }

      <div class="d-flex flex-wrap justify-content-between align-items-center gap-3 mb-4">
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
        </div>
      </div>

      @if (feedbackMessage()) {
        <div class="alert border-0 rounded-4 shadow-sm py-2 px-3 mb-3 small d-flex justify-content-between align-items-center"
             [ngClass]="feedbackMessage()!.type === 'error' ? 'alert-danger' : 'alert-success'">
          <span>{{ feedbackMessage()!.text }}</span>
          <button type="button" class="btn-close btn-sm" (click)="feedbackMessage.set(null)"></button>
        </div>
      }

      <!-- KPI Summary Cards -->
      <div class="row g-3 mb-4">
        <div class="col-md-3 col-6">
          <div class="vb-surface p-3">
            <span class="text-slate small fw-semibold">Total Meetings</span>
            <h3 class="fw-bold text-navy font-mono mb-0 mt-1">{{ appointments().length }}</h3>
            <span class="text-muted" style="font-size: 0.72rem;">Scheduled engagements</span>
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
            <span class="text-muted" style="font-size: 0.72rem;">Past sessions</span>
          </div>
        </div>
      </div>

      <!-- Meetings List Table -->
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
            <h5 class="fw-semibold text-navy mb-1">No meetings in this view</h5>
            <p class="text-slate small mb-0">Incoming meeting requests from investors and enterprise customers will appear here.</p>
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
                      <div class="fw-semibold text-navy">{{ apt.title || (apt.startupName ? apt.startupName + ' Discussion' : 'Investor Meeting') }}</div>
                      @if (apt.startupName) {
                        <div class="text-gold small" style="font-size: 0.72rem;">{{ apt.startupName }}</div>
                      }
                      @if (apt.notes) {
                        <div class="text-muted text-truncate" style="max-width: 220px; font-size: 0.72rem;">{{ apt.notes }}</div>
                      }
                    </td>
                    <td>
                      <span class="text-slate">{{ (apt.scheduledTime || apt.startTime) | istDate:'datetime' }}</span>
                      <small class="d-block text-muted" style="font-size: 0.7rem;">{{ apt.durationMinutes || 30 }} mins</small>
                    </td>
                    <td>
                      <span class="badge bg-light text-navy border font-monospace">
                        {{ (apt.meetingType || apt.appointmentType) === 'PRODUCT_DEMO' ? 'Product Demo' : ((apt.meetingType || apt.appointmentType) === 'MENTORSHIP' ? 'Mentorship' : 'Investor Meeting') }}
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
                            @if (apt.status === 'REQUESTED' || apt.status === 'PENDING') {
                              <li><button class="dropdown-item text-success py-2 rounded-2" (click)="openConfirmModal(apt); closeDropdown()">✓ Accept Meeting</button></li>
                              <li><button class="dropdown-item text-danger py-2 rounded-2" (click)="rejectMeeting(apt.id); closeDropdown()">✕ Reject Meeting</button></li>
                            }
                            <li><button class="dropdown-item text-primary py-2 rounded-2" (click)="openRescheduleModal(apt); closeDropdown()">Reschedule</button></li>
                            @if (apt.status !== 'CANCELLED' && apt.status !== 'COMPLETED') {
                              <li><button class="dropdown-item text-muted py-2 rounded-2" (click)="cancelMeeting(apt.id); closeDropdown()">Cancel</button></li>
                              <li><button class="dropdown-item text-navy py-2 rounded-2" (click)="completeMeeting(apt.id); closeDropdown()">Mark Completed</button></li>
                            }
                          </ul>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Meeting Details Modal -->
      @if (appointmentDetails) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 540px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-navy mb-0">{{ appointmentDetails.title || appointmentDetails.startupName || 'Meeting Details' }}</h5>
              <button class="btn-close" (click)="appointmentDetails = null"></button>
            </div>
            <div class="small mb-3 p-3 rounded-3 vb-subtle-card">
              <div class="mb-1"><strong>Participant:</strong> {{ getPartnerName(appointmentDetails) }} ({{ getPartnerEmail(appointmentDetails) }})</div>
              <div class="mb-1"><strong>Startup:</strong> {{ appointmentDetails.startupName || 'VentureBridge Venture' }}</div>
              <div class="mb-1"><strong>Scheduled (IST):</strong> {{ (appointmentDetails.scheduledTime || appointmentDetails.startTime) | istDate:'datetime' }}</div>
              <div><strong>Status:</strong> {{ getStatusLabel(appointmentDetails.status) }}</div>
              @if (appointmentDetails.notes) {
                <div class="mt-2 pt-2 border-top text-slate">{{ appointmentDetails.notes }}</div>
              }
            </div>
            <div class="d-flex justify-content-end gap-2">
              @if (appointmentDetails.meetingLink) {
                <a [href]="appointmentDetails.meetingLink" target="_blank" rel="noopener noreferrer" class="btn btn-gold btn-sm rounded-pill px-3">Join Meeting ↗</a>
              }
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
              <h5 class="fw-bold text-navy mb-0">Confirm Meeting</h5>
              <button class="btn-close" (click)="selectedAppointment = null"></button>
            </div>

            <p class="text-slate small mb-3">
              Confirm meeting with <strong>{{ getPartnerName(selectedAppointment) }}</strong> ({{ getPartnerEmail(selectedAppointment) }}).
            </p>

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Video Conference URL (Google Meet / Zoom)</label>
              <input type="url" class="form-control" [(ngModel)]="meetingUrl" placeholder="https://meet.google.com/vb-meeting" />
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
              <h5 class="fw-bold text-navy mb-0">Reschedule Meeting</h5>
              <button class="btn-close" (click)="appointmentToReschedule = null"></button>
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">New Date &amp; Time (IST)</label>
              <input type="datetime-local" class="form-control" [(ngModel)]="rescheduleDateTime" />
            </div>

            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Reason for Rescheduling (Optional)</label>
              <textarea class="form-control" rows="2" [(ngModel)]="rescheduleReason" placeholder="Share an updated time note..."></textarea>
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
    .avatar-circle {
      width: 34px;
      height: 34px;
      border-radius: 50%;
      background-color: var(--color-bg-secondary);
      border: 1px solid var(--border-color);
      font-size: 0.76rem;
    }
  `]
})
export class FounderAppointmentsComponent implements OnInit {
  @Input() embedded = false;

  private appointmentService = inject(AppointmentService);
  private authService = inject(AuthService);

  activeTab = signal<FounderMeetingsTab>('ALL');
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

  currentUserId = computed(() => this.authService.currentUser()?.id || 0);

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

  @HostListener('document:click')
  onDocumentClick(): void {
    this.closeDropdown();
  }

  ngOnInit(): void {
    this.loadData();
  }

  switchTab(tab: FounderMeetingsTab): void {
    this.activeTab.set(tab);
  }

  tabHeading(): string {
    switch (this.activeTab()) {
      case 'UPCOMING': return 'Upcoming Confirmed Meetings';
      case 'PENDING': return 'Pending Meeting Requests';
      case 'COMPLETED': return 'Completed Meetings';
      default: return 'All Scheduled Meetings';
    }
  }

  loadData(): void {
    this.isLoading.set(true);
    this.appointmentService.getMyAppointments().pipe(catchError(() => of(null))).subscribe({
      next: (apts) => {
        this.isLoading.set(false);
        if (apts?.success && apts.data) {
          this.appointments.set(apts.data);
        }
      },
      error: () => {
        this.isLoading.set(false);
      }
    });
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
    this.meetingUrl = apt.meetingLink || 'https://meet.google.com/vb-meeting-' + apt.id;
  }

  confirmMeeting(): void {
    if (!this.selectedAppointment) return;
    const aptId = this.selectedAppointment.id;
    this.appointmentService.confirmAppointment(aptId, this.meetingUrl).subscribe({
      next: () => {
        this.selectedAppointment = null;
        this.feedbackMessage.set({ type: 'success', text: 'Meeting confirmed and participant notified.' });
        this.loadData();
      },
      error: (err) => {
        this.feedbackMessage.set({ type: 'error', text: err?.error?.message || 'Failed to confirm meeting.' });
      }
    });
  }

  rejectMeeting(id: number): void {
    this.appointmentService.cancelAppointment(id, 'Declined by founder').subscribe({
      next: () => {
        this.feedbackMessage.set({ type: 'success', text: 'Meeting request declined.' });
        this.loadData();
      },
      error: (err) => {
        this.feedbackMessage.set({ type: 'error', text: err?.error?.message || 'Failed to decline meeting.' });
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
        this.feedbackMessage.set({ type: 'success', text: 'Meeting cancelled.' });
        this.loadData();
      },
      error: (err) => {
        this.feedbackMessage.set({ type: 'error', text: err?.error?.message || 'Failed to cancel meeting.' });
      }
    });
  }

  completeMeeting(id: number): void {
    this.appointments.update(list => list.map(a => a.id === id ? { ...a, status: 'COMPLETED' } : a));
  }
}
