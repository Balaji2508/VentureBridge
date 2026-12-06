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
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Meeting Ledger</span>
          <h1 class="vb-page-title">Global Appointment &amp; Meeting Ledger</h1>
          <p class="vb-page-subtitle">Platform-wide overview of investor pitch sessions, customer demos, and VC meetings</p>
        </div>
      </div>

      <div class="vb-surface overflow-hidden">
        @if (isLoading()) {
          <div class="p-4">
            @for (i of [1,2,3]; track i) {
              <div class="vb-skeleton mb-2" style="height: 50px;"></div>
            }
          </div>
        } @else if (appointments().length === 0) {
          <div class="vb-empty-state">
            <h5 class="fw-semibold text-navy mb-0">No appointments recorded yet</h5>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table vb-table align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-4">Participants</th>
                  <th>Type</th>
                  <th>Startup Entity</th>
                  <th>Scheduled (IST)</th>
                  <th>Duration</th>
                  <th>Status</th>
                  <th class="text-end pe-4">Meeting Link</th>
                </tr>
              </thead>
              <tbody>
                @for (a of appointments(); track a.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-semibold text-navy">{{ a.requesterName }}</div>
                      <small class="text-muted">with {{ a.recipientName }}</small>
                    </td>
                    <td>
                      <span class="badge bg-subtle text-navy border small">{{ a.meetingType }}</span>
                    </td>
                    <td class="text-navy small fw-semibold">
                      {{ a.startupName || 'Deal Room' }}
                    </td>
                    <td class="text-slate small font-mono">
                      {{ a.scheduledTime | istDate:'datetime' }}
                    </td>
                    <td class="text-slate small font-mono">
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
                        <a [href]="a.meetingLink" target="_blank" class="btn btn-outline-success btn-sm">
                          Join Link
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
