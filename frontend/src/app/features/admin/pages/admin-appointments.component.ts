import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppointmentService } from '../../../core/services/appointment.service';
import { Appointment } from '../../../core/models/appointment.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-admin-appointments',
  standalone: true,
  imports: [CommonModule, IstDatePipe],
  template: `
    <div class="admin-appointments-page">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Global Appointment & Meeting Ledger</h3>
          <p class="text-slate small mb-0">Platform-wide overview of investor pitch sessions, customer demos, and VC meetings</p>
        </div>
      </div>

      <div class="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
        @if (isLoading()) {
          <div class="text-center py-5">
            <div class="spinner-border text-primary" role="status"></div>
            <div class="text-muted mt-2">Loading platform appointments...</div>
          </div>
        } @else if (appointments().length === 0) {
          <div class="p-5 text-center text-muted">
            <h5>No appointments recorded yet</h5>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table align-middle mb-0">
              <thead class="bg-light">
                <tr class="small text-navy">
                  <th class="ps-4">PARTICIPANTS</th>
                  <th>TYPE</th>
                  <th>STARTUP ENTITY</th>
                  <th>SCHEDULED (IST)</th>
                  <th>DURATION</th>
                  <th>STATUS</th>
                  <th class="text-end pe-4">MEETING LINK</th>
                </tr>
              </thead>
              <tbody>
                @for (a of appointments(); track a.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-bold text-navy">{{ a.requesterName }}</div>
                      <small class="text-muted">with {{ a.recipientName }}</small>
                    </td>
                    <td>
                      <span class="badge bg-light text-navy border small">{{ a.meetingType }}</span>
                    </td>
                    <td class="text-navy small fw-semibold">
                      {{ a.startupName || 'Deal Room' }}
                    </td>
                    <td class="text-slate small">
                      {{ a.scheduledTime | istDate:'datetime' }}
                    </td>
                    <td class="text-slate small">
                      {{ a.durationMinutes || 45 }} mins
                    </td>
                    <td>
                      <span class="badge rounded-pill small px-3 py-1"
                        [ngClass]="a.status === 'CONFIRMED' ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-warning-subtle text-warning-emphasis border border-warning-subtle'">
                        {{ a.status }}
                      </span>
                    </td>
                    <td class="text-end pe-4">
                      @if (a.meetingLink) {
                        <a [href]="a.meetingLink" target="_blank" class="btn btn-outline-success btn-sm rounded-pill px-3">
                          Link
                        </a>
                      } @else {
                        <span class="text-muted small">TBD</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `
})
export class AdminAppointmentsComponent implements OnInit {
  private appointmentService = inject(AppointmentService);
  appointments = signal<Appointment[]>([]);
  isLoading = signal(true);

  ngOnInit(): void {
    this.appointmentService.getMyAppointments().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.appointments.set(res.data);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }
}
