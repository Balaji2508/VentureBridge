import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AppointmentService } from '../../../core/services/appointment.service';
import { AuthService } from '../../../core/services/auth.service';
import { Appointment } from '../../../core/models/appointment.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-investor-appointments',
  standalone: true,
  imports: [CommonModule, RouterModule, IstDatePipe],
  template: `
    <div class="investor-meetings-page">
      <!-- Page Header -->
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Meeting Schedule</div>
          <h1 class="vb-page-title">Meetings</h1>
          <p class="vb-page-subtitle">Manage your requested and scheduled founder meetings (IST) from Startup Idea profiles</p>
        </div>

        <a routerLink="/investor/explore" class="btn btn-gold btn-sm d-inline-flex align-items-center gap-1">
          Explore Startup Ideas →
        </a>
      </div>

      @if (actionError()) {
        <div class="alert alert-danger border-0 rounded-4 shadow-sm py-2 px-3 mb-3 small d-flex justify-content-between align-items-center">
          <span>{{ actionError() }}</span>
          <button type="button" class="btn-close btn-sm" (click)="actionError.set(null)"></button>
        </div>
      }

      <!-- Quick Filter Pills -->
      <div class="d-flex flex-wrap gap-2 mb-4 pb-1">
        <button
          type="button"
          class="btn btn-sm rounded-pill px-3 text-nowrap-btn filter-pill"
          [ngClass]="activeFilter === 'ALL' ? 'btn-navy active-filter' : 'btn-pill-subtle'"
          (click)="filterBy('ALL')">
          All Meetings ({{ appointments().length }})
        </button>
        <button
          type="button"
          class="btn btn-sm rounded-pill px-3 text-nowrap-btn filter-pill"
          [ngClass]="activeFilter === 'CONFIRMED' ? 'btn-success text-white active-filter' : 'btn-pill-subtle'"
          (click)="filterBy('CONFIRMED')">
          Confirmed
        </button>
        <button
          type="button"
          class="btn btn-sm rounded-pill px-3 text-nowrap-btn filter-pill"
          [ngClass]="activeFilter === 'PENDING' ? 'btn-warning text-dark active-filter' : 'btn-pill-subtle'"
          (click)="filterBy('PENDING')">
          Pending
        </button>
        <button
          type="button"
          class="btn btn-sm rounded-pill px-3 text-nowrap-btn filter-pill"
          [ngClass]="activeFilter === 'COMPLETED' ? 'btn-secondary text-white active-filter' : 'btn-pill-subtle'"
          (click)="filterBy('COMPLETED')">
          Completed
        </button>
      </div>

      <!-- Meetings List -->
      @if (isLoadingAppointments()) {
        <div class="text-center py-5">
          <div class="spinner-border text-gold" role="status"></div>
          <div class="text-muted mt-2">Loading your meetings...</div>
        </div>
      } @else if (filteredList().length === 0) {
        <div class="vb-surface vb-empty-state">
          <div class="vb-empty-icon mb-3">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
          </div>
          <h5 class="fw-semibold text-navy mb-1">No meetings found</h5>
          <p class="text-slate small mb-3">Browse approved startup ideas in Explore Startups and click "Request Meeting" to connect with founders.</p>
          <a routerLink="/investor/explore" class="btn btn-gold btn-sm rounded-pill px-4">Explore Startups</a>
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

      <!-- Meeting Details Modal -->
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
                <div class="p-3 rounded-3 vb-subtle-card mb-3">
                  <div class="d-flex justify-content-between py-1 border-bottom">
                    <span class="text-muted">Founder</span>
                    <strong class="text-navy">{{ getPartnerName(selectedAppointmentDetails) }}</strong>
                  </div>
                  <div class="d-flex justify-content-between py-1 border-bottom">
                    <span class="text-muted">Scheduled (IST)</span>
                    <strong class="text-navy">{{ (selectedAppointmentDetails.scheduledTime || selectedAppointmentDetails.startTime) | istDate:'datetime' }}</strong>
                  </div>
                  <div class="d-flex justify-content-between py-1 border-bottom">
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
              <div class="modal-footer border-top px-4 py-3 d-flex justify-content-end gap-2">
                @if (isConfirmedStatus(selectedAppointmentDetails.status) && selectedAppointmentDetails.meetingLink) {
                  <a [href]="selectedAppointmentDetails.meetingLink" target="_blank" rel="noopener noreferrer" class="btn btn-success rounded-pill px-3">
                    Join Meet ↗
                  </a>
                }
                <button type="button" class="btn btn-outline-secondary rounded-pill px-3" (click)="selectedAppointmentDetails = null">Close</button>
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
  `]
})
export class InvestorAppointmentsComponent implements OnInit {
  private appointmentService = inject(AppointmentService);
  authService = inject(AuthService);

  appointments = signal<Appointment[]>([]);
  filteredList = signal<Appointment[]>([]);
  activeFilter = 'ALL';
  isLoadingAppointments = signal(true);
  selectedAppointmentDetails: Appointment | null = null;
  actionError = signal<string | null>(null);

  ngOnInit(): void {
    this.loadAppointments();
  }

  loadAppointments(): void {
    this.isLoadingAppointments.set(true);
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

  getPartnerName(apt: Appointment): string {
    const myId = this.authService.currentUser()?.id;
    if (myId && apt.hostUserId === myId) {
      return apt.attendeeName || apt.requesterName || 'Founder';
    }
    return apt.hostName || apt.recipientName || apt.requesterName || 'Founder';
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
        this.actionError.set(err.error?.message || 'Could not confirm meeting.');
        this.loadAppointments();
      }
    });
  }

  cancelAppointment(id: number): void {
    this.actionError.set(null);
    this.appointmentService.cancelAppointment(id, 'Cancelled by investor').subscribe({
      next: () => this.loadAppointments(),
      error: (err) => {
        this.actionError.set(err.error?.message || 'Could not cancel meeting.');
        this.loadAppointments();
      }
    });
  }
}
