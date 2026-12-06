import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AppointmentService } from '../../../core/services/appointment.service';
import { StartupService } from '../../../core/services/startup.service';
import { ProductService } from '../../../core/services/product.service';
import { Appointment } from '../../../core/models/appointment.models';
import { Startup } from '../../../core/models/startup.models';
import { Product } from '../../../core/models/product.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

type FilterTab = 'ALL' | 'UPCOMING' | 'PENDING' | 'CONFIRMED' | 'PAST';

@Component({
  selector: 'app-customer-demos',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, IstDatePipe],
  template: `
    <div class="customer-demos-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Vendor Evaluations</span>
          <h1 class="vb-page-title">Appointments &amp; Product Demonstrations</h1>
          <p class="vb-page-subtitle">Scheduled walkthroughs, technical architecture deep-dives, and procurement sessions</p>
        </div>
        <div class="d-flex gap-2">
          <button type="button" class="btn btn-gold btn-sm d-inline-flex align-items-center gap-1" (click)="openBookingModal()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
            Request Demo / Meeting
          </button>
        </div>
      </div>

      <!-- Filter Tabs & Stats -->
      <div class="d-flex flex-wrap gap-3 mb-4 align-items-center justify-content-between">
        <div class="vb-segmented" role="group">
          <button type="button" [class.active]="activeTab() === 'ALL'" (click)="activeTab.set('ALL')">
            All ({{ allDemos().length }})
          </button>
          <button type="button" [class.active]="activeTab() === 'UPCOMING'" (click)="activeTab.set('UPCOMING')">
            Upcoming ({{ upcomingCount() }})
          </button>
          <button type="button" [class.active]="activeTab() === 'PENDING'" (click)="activeTab.set('PENDING')">
            Pending ({{ pendingCount() }})
          </button>
          <button type="button" [class.active]="activeTab() === 'CONFIRMED'" (click)="activeTab.set('CONFIRMED')">
            Confirmed ({{ confirmedCount() }})
          </button>
          <button type="button" [class.active]="activeTab() === 'PAST'" (click)="activeTab.set('PAST')">
            Past ({{ pastCount() }})
          </button>
        </div>

        <div class="small text-slate">
          Showing <strong class="font-mono text-navy">{{ filteredDemos().length }}</strong> session{{ filteredDemos().length === 1 ? '' : 's' }}
        </div>
      </div>

      <!-- Content Area -->
      @if (isLoading()) {
        <div class="vb-surface p-4">
          @for (i of [1,2,3]; track i) {
            <div class="vb-skeleton mb-2" style="height: 68px;"></div>
          }
        </div>
      } @else if (filteredDemos().length === 0) {
        <div class="vb-surface vb-empty-state">
          <div class="vb-empty-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg>
          </div>
          <h5 class="fw-semibold text-navy mb-1">No appointments in this view</h5>
          <p class="text-slate small mb-4" style="max-width: 420px; margin: 0 auto;">
            @if (activeTab() === 'PENDING') {
              You have no pending meeting or demo requests awaiting vendor confirmation.
            } @else if (activeTab() === 'CONFIRMED') {
              You have no confirmed sessions scheduled right now.
            } @else {
              Browse accredited Indian software and startup solutions, or schedule a live walkthrough with founders.
            }
          </p>
          <div class="d-inline-flex gap-2 justify-content-center">
            <button type="button" class="btn btn-gold btn-sm rounded-pill px-4" (click)="openBookingModal()">
              Schedule Demo Now
            </button>
            <a routerLink="/customer/products" class="btn btn-outline-secondary btn-sm rounded-pill px-4">
              Browse Products
            </a>
          </div>
        </div>
      } @else {
        <div class="row g-4">
          @for (d of filteredDemos(); track d.id) {
            <div class="col-lg-6">
              <div class="card border-0 shadow-sm rounded-4 p-4 vb-dash-card h-100 border-start border-4"
                [class.border-success]="isConfirmed(d.status)"
                [class.border-warning]="isPending(d.status)"
                [class.border-info]="isRescheduled(d.status)"
                [class.border-secondary]="isPastOrCancelled(d)">

                <!-- Card Header -->
                <div class="d-flex justify-content-between align-items-start mb-3">
                  <div>
                    <div class="d-flex align-items-center gap-2 mb-1">
                      <span class="badge bg-light text-navy border small">
                        {{ formatPurpose(d.appointmentType || d.meetingType) }}
                      </span>
                      @if (d.productName) {
                        <span class="badge bg-primary-subtle text-primary border border-primary-subtle small">
                          {{ d.productName }}
                        </span>
                      }
                    </div>
                    <h5 class="fw-semibold text-navy mb-0">{{ d.startupName || d.title || 'Enterprise Walkthrough' }}</h5>
                  </div>

                  <span class="badge rounded-pill px-3 py-1 small" [ngClass]="getStatusBadgeClass(d.status)">
                    {{ formatStatus(d.status) }}
                  </span>
                </div>

                <!-- Schedule Details Box -->
                <div class="p-3 vb-subtle-card rounded-3 mb-3 small">
                  <div class="d-flex align-items-center gap-2 mb-2">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="text-gold flex-shrink-0"><circle cx="12" cy="12" r="10"></circle><polyline points="12 6 12 12 16 14"></polyline></svg>
                    <div>
                      <strong class="text-navy font-mono">{{ (d.startTime || d.scheduledTime) | istDate:'datetime' }}</strong>
                      <span class="text-slate ms-2">({{ d.durationMinutes || 30 }} mins)</span>
                    </div>
                  </div>
                  <div class="d-flex align-items-center gap-2 text-slate mb-1">
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="flex-shrink-0"><path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2"></path><circle cx="12" cy="7" r="4"></circle></svg>
                    <span>Host: <strong class="text-navy">{{ d.hostName || d.recipientName || 'Product Specialist' }}</strong></span>
                  </div>
                  @if (d.notes) {
                    <div class="mt-2 text-slate pt-2 border-top" style="font-style: italic;">
                      "{{ d.notes }}"
                    </div>
                  }
                </div>

                <!-- Actions Footer -->
                <div class="d-flex flex-wrap gap-2 mt-auto align-items-center pt-2">
                  @if (isConfirmed(d.status) && d.meetingLink) {
                    <a [href]="d.meetingLink" target="_blank" class="btn btn-success btn-sm d-inline-flex align-items-center gap-1">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="23 7 16 12 23 17 23 7"></polygon><rect x="1" y="5" width="15" height="14" rx="2" ry="2"></rect></svg>
                      Join Video Meeting ↗
                    </a>
                  }

                  <!-- Message Founder Shortcut -->
                  @if (d.hostUserId || d.recipientId) {
                    <a
                      [routerLink]="['/customer/messages']"
                      [queryParams]="{ partnerId: d.hostUserId || d.recipientId, partnerName: d.hostName || d.recipientName, startupName: d.startupName }"
                      class="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-1">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                      Message Host
                    </a>
                  }

                  <!-- Reschedule Option -->
                  @if (canReschedule(d.status)) {
                    <button type="button" class="btn btn-outline-warning btn-sm" (click)="openRescheduleModal(d)">
                      Reschedule
                    </button>
                  }

                  <!-- Cancel Option -->
                  @if (canCancel(d.status)) {
                    <button type="button" class="btn btn-outline-danger btn-sm rounded-pill px-3 ms-auto" (click)="openCancelModal(d)">
                      Cancel
                    </button>
                  }
                </div>

              </div>
            </div>
          }
        </div>
      }

      <!-- BOOKING MODAL -->
      @if (showBookingModal()) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.65); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered modal-lg">
            <div class="modal-content border-0 shadow-lg rounded-4 vb-dash-card">

              <div class="modal-header border-bottom px-4 pt-4 pb-3" style="border-color: var(--border-color) !important;">
                <h5 class="modal-title fw-bold text-navy">Schedule Meeting / Request Product Demo</h5>
                <button type="button" class="btn-close" (click)="closeBookingModal()"></button>
              </div>

              <div class="modal-body p-4">
                @if (bookingSuccess()) {
                  <div class="alert alert-success rounded-3 border-0 py-3 text-center">
                    <div class="fs-3 mb-1">✓</div>
                    <h5 class="fw-bold">Meeting Request Submitted!</h5>
                    <p class="small mb-0">The founder has been notified. You can track confirmation status directly in this dashboard.</p>
                  </div>
                } @else {
                  @if (bookingError()) {
                    <div class="alert alert-danger rounded-3 py-2 px-3 small mb-3">
                      {{ bookingError() }}
                    </div>
                  }

                  <form (ngSubmit)="submitBooking()">
                    <div class="row g-3 mb-3">
                      <!-- Select Startup -->
                      <div class="col-md-6">
                        <label class="form-label small fw-semibold text-navy">Startup / Vendor <span class="text-danger">*</span></label>
                        <select
                          class="form-select rounded-3"
                          [(ngModel)]="bookStartupId"
                          name="startupId"
                          (change)="onStartupChange()"
                          required>
                          <option [ngValue]="null">-- Select Verified Startup --</option>
                          @for (st of availableStartups(); track st.id) {
                            <option [value]="st.id">{{ st.name }} ({{ st.industry || 'Tech' }})</option>
                          }
                        </select>
                      </div>

                      <!-- Select Product (Optional) -->
                      <div class="col-md-6">
                        <label class="form-label small fw-semibold text-navy">Product / Offering (Optional)</label>
                        <select class="form-select rounded-3" [(ngModel)]="bookProductId" name="productId">
                          <option [ngValue]="null">-- General Startup Walkthrough --</option>
                          @for (p of filteredProducts(); track p.id) {
                            <option [value]="p.id">{{ p.name }}</option>
                          }
                        </select>
                      </div>
                    </div>

                    <div class="row g-3 mb-3">
                      <!-- Purpose -->
                      <div class="col-md-6">
                        <label class="form-label small fw-semibold text-navy">Meeting Purpose <span class="text-danger">*</span></label>
                        <select class="form-select rounded-3" [(ngModel)]="bookPurpose" name="purpose">
                          <option value="PRODUCT_DEMO">Live Product Demonstration (45 min)</option>
                          <option value="PITCH_MEETING">Founder Pitch & Architecture Overview (30 min)</option>
                          <option value="PARTNERSHIP_DISCUSSION">Enterprise Procurement & Custom SLA (45 min)</option>
                          <option value="DUE_DILIGENCE">Security & Compliance Diligence (60 min)</option>
                        </select>
                      </div>

                      <!-- Date & Time -->
                      <div class="col-md-6">
                        <label class="form-label small fw-semibold text-navy">Date & Time (IST) <span class="text-danger">*</span></label>
                        <input
                          type="datetime-local"
                          class="form-control rounded-3"
                          [(ngModel)]="bookDateTime"
                          name="dateTime"
                          [min]="minDateTime"
                          required />
                        <div class="form-text small" style="font-size: 0.72rem;">Indian Standard Time (IST). Past dates are prevented.</div>
                      </div>
                    </div>

                    <!-- Meeting Notes -->
                    <div class="mb-3">
                      <label class="form-label small fw-semibold text-navy">Requirements / Questions for the Founder</label>
                      <textarea
                        rows="3"
                        class="form-control rounded-3"
                        [(ngModel)]="bookNotes"
                        name="notes"
                        placeholder="Share your company context, specific integrations you wish to see, or attendee counts..."></textarea>
                    </div>

                    <div class="d-flex justify-content-end gap-2 pt-2">
                      <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="closeBookingModal()">
                        Cancel
                      </button>
                      <button
                        type="submit"
                        class="btn btn-gold rounded-pill px-4 fw-semibold"
                        [disabled]="!bookStartupId || !bookDateTime || isSubmitting()">
                        @if (isSubmitting()) {
                          <span class="spinner-border spinner-border-sm me-1" role="status"></span> Submitting...
                        } @else {
                          Confirm Request
                        }
                      </button>
                    </div>
                  </form>
                }
              </div>

            </div>
          </div>
        </div>
      }

      <!-- RESCHEDULE MODAL -->
      @if (activeRescheduleDemo()) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.65); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg rounded-4 vb-dash-card">

              <div class="modal-header border-bottom px-4 pt-4 pb-3" style="border-color: var(--border-color) !important;">
                <h5 class="modal-title fw-bold text-navy">Request Rescheduling</h5>
                <button type="button" class="btn-close" (click)="activeRescheduleDemo.set(null)"></button>
              </div>

              <div class="modal-body p-4">
                @if (rescheduleError()) {
                  <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3">
                    {{ rescheduleError() }}
                  </div>
                }

                <p class="small text-slate mb-3">
                  Propose a new date and time for your meeting with <strong>{{ activeRescheduleDemo()?.startupName || activeRescheduleDemo()?.hostName }}</strong>.
                </p>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Proposed New Date & Time (IST)</label>
                  <input
                    type="datetime-local"
                    class="form-control rounded-3"
                    [(ngModel)]="rescheduleDateTime"
                    [min]="minDateTime" />
                </div>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Reason / Availability Note</label>
                  <textarea
                    rows="2"
                    class="form-control rounded-3"
                    [(ngModel)]="rescheduleReason"
                    placeholder="Briefly state why you are requesting to reschedule..."></textarea>
                </div>

                <div class="d-flex justify-content-end gap-2 pt-2">
                  <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="activeRescheduleDemo.set(null)">
                    Cancel
                  </button>
                  <button
                    type="button"
                    class="btn btn-gold rounded-pill px-4 fw-semibold"
                    [disabled]="!rescheduleDateTime || isSubmitting()"
                    (click)="submitReschedule()">
                    @if (isSubmitting()) {
                      <span class="spinner-border spinner-border-sm me-1" role="status"></span> Updating...
                    } @else {
                      Submit Reschedule Request
                    }
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      }

      <!-- CANCEL MODAL -->
      @if (activeCancelDemo()) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.65); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg rounded-4 vb-dash-card">

              <div class="modal-header border-bottom px-4 pt-4 pb-3" style="border-color: var(--border-color) !important;">
                <h5 class="modal-title fw-bold text-navy">Cancel Appointment</h5>
                <button type="button" class="btn-close" (click)="activeCancelDemo.set(null)"></button>
              </div>

              <div class="modal-body p-4">
                <p class="small text-slate mb-3">
                  Are you sure you want to cancel your appointment with <strong>{{ activeCancelDemo()?.startupName || activeCancelDemo()?.hostName }}</strong>?
                </p>

                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Reason for Cancellation</label>
                  <input
                    type="text"
                    class="form-control rounded-3"
                    [(ngModel)]="cancelReason"
                    placeholder="e.g. Schedule conflict, requirements changed" />
                </div>

                <div class="d-flex justify-content-end gap-2 pt-2">
                  <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="activeCancelDemo.set(null)">
                    Keep Appointment
                  </button>
                  <button
                    type="button"
                    class="btn btn-danger rounded-pill px-4 fw-semibold"
                    [disabled]="isSubmitting()"
                    (click)="submitCancel()">
                    @if (isSubmitting()) {
                      <span class="spinner-border spinner-border-sm me-1" role="status"></span> Cancelling...
                    } @else {
                      Confirm Cancellation
                    }
                  </button>
                </div>
              </div>

            </div>
          </div>
        </div>
      }

    </div>
  `
})
export class CustomerDemosComponent implements OnInit {
  private appointmentService = inject(AppointmentService);
  private startupService = inject(StartupService);
  private productService = inject(ProductService);

  allDemos = signal<Appointment[]>([]);
  availableStartups = signal<Startup[]>([]);
  availableProducts = signal<Product[]>([]);

  isLoading = signal(true);
  isSubmitting = signal(false);
  activeTab = signal<FilterTab>('ALL');

  // Booking Modal State
  showBookingModal = signal(false);
  bookingSuccess = signal(false);
  bookingError = signal<string | null>(null);
  bookStartupId: number | null = null;
  bookProductId: number | null = null;
  bookPurpose = 'PRODUCT_DEMO';
  bookDateTime = '';
  bookNotes = '';
  minDateTime = '';

  // Reschedule State
  activeRescheduleDemo = signal<Appointment | null>(null);
  rescheduleDateTime = '';
  rescheduleReason = '';
  rescheduleError = signal<string | null>(null);

  // Cancel State
  activeCancelDemo = signal<Appointment | null>(null);
  cancelReason = 'Cancelled by customer';

  filteredProducts = computed(() => {
    if (!this.bookStartupId) return this.availableProducts();
    return this.availableProducts().filter(p => p.startupId === Number(this.bookStartupId));
  });

  filteredDemos = computed(() => {
    const list = this.allDemos();
    const tab = this.activeTab();
    const now = new Date();

    switch (tab) {
      case 'UPCOMING':
        return list.filter(d => {
          const dt = new Date(d.startTime || d.scheduledTime || '');
          return dt >= now && !['CANCELLED', 'REJECTED', 'COMPLETED'].includes(d.status);
        });
      case 'PENDING':
        return list.filter(d => this.isPending(d.status));
      case 'CONFIRMED':
        return list.filter(d => this.isConfirmed(d.status));
      case 'PAST':
        return list.filter(d => {
          const dt = new Date(d.startTime || d.scheduledTime || '');
          return dt < now || ['COMPLETED', 'CANCELLED', 'REJECTED'].includes(d.status);
        });
      default:
        return list;
    }
  });

  upcomingCount = computed(() => {
    const now = new Date();
    return this.allDemos().filter(d => {
      const dt = new Date(d.startTime || d.scheduledTime || '');
      return dt >= now && !['CANCELLED', 'REJECTED', 'COMPLETED'].includes(d.status);
    }).length;
  });

  pendingCount = computed(() => this.allDemos().filter(d => this.isPending(d.status)).length);
  confirmedCount = computed(() => this.allDemos().filter(d => this.isConfirmed(d.status)).length);
  pastCount = computed(() => {
    const now = new Date();
    return this.allDemos().filter(d => {
      const dt = new Date(d.startTime || d.scheduledTime || '');
      return dt < now || ['COMPLETED', 'CANCELLED', 'REJECTED'].includes(d.status);
    }).length;
  });

  ngOnInit(): void {
    const tomorrow = new Date(Date.now() + 86400000);
    tomorrow.setHours(11, 0, 0, 0);
    this.minDateTime = new Date().toISOString().slice(0, 16);
    this.bookDateTime = tomorrow.toISOString().slice(0, 16);

    this.loadDemos();
    this.loadMetadata();
  }

  loadDemos(): void {
    this.isLoading.set(true);
    this.appointmentService.getMyAppointments().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.allDemos.set(res.data);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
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

  openBookingModal(preselectedStartupId?: number, preselectedProductId?: number): void {
    this.bookingSuccess.set(false);
    this.bookingError.set(null);
    this.bookStartupId = preselectedStartupId || null;
    this.bookProductId = preselectedProductId || null;
    this.bookPurpose = 'PRODUCT_DEMO';
    this.bookNotes = '';

    const tomorrow = new Date(Date.now() + 86400000);
    tomorrow.setHours(11, 0, 0, 0);
    this.bookDateTime = tomorrow.toISOString().slice(0, 16);
    this.showBookingModal.set(true);
  }

  closeBookingModal(): void {
    this.showBookingModal.set(false);
  }

  onStartupChange(): void {
    this.bookProductId = null;
  }

  submitBooking(): void {
    if (!this.bookStartupId || !this.bookDateTime) return;
    this.isSubmitting.set(true);
    this.bookingError.set(null);

    const st = this.availableStartups().find(s => s.id === Number(this.bookStartupId));
    const pr = this.availableProducts().find(p => p.id === Number(this.bookProductId));

    this.appointmentService.createAppointment({
      hostUserId: st?.founderId,
      recipientId: st?.founderId,
      startupId: Number(this.bookStartupId),
      productId: this.bookProductId ? Number(this.bookProductId) : undefined,
      title: pr ? `Demo: ${pr.name}` : `Meeting: ${st?.name || 'Startup'}`,
      appointmentType: this.bookPurpose as any,
      meetingType: this.bookPurpose,
      scheduledTime: new Date(this.bookDateTime).toISOString(),
      durationMinutes: this.bookPurpose === 'DUE_DILIGENCE' ? 60 : 45,
      notes: this.bookNotes || 'Enterprise product demonstration & discussion'
    }).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        if (res.success) {
          this.bookingSuccess.set(true);
          setTimeout(() => {
            this.closeBookingModal();
            this.loadDemos();
          }, 1400);
        }
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.bookingError.set(err.error?.message || 'Failed to book appointment. Please verify details and try again.');
      }
    });
  }

  openRescheduleModal(demo: Appointment): void {
    this.activeRescheduleDemo.set(demo);
    this.rescheduleError.set(null);
    this.rescheduleReason = '';
    const nextDay = new Date(Date.now() + 86400000 * 2);
    nextDay.setHours(14, 0, 0, 0);
    this.rescheduleDateTime = nextDay.toISOString().slice(0, 16);
  }

  submitReschedule(): void {
    const demo = this.activeRescheduleDemo();
    if (!demo || !this.rescheduleDateTime) return;
    this.isSubmitting.set(true);
    this.rescheduleError.set(null);

    const newStart = new Date(this.rescheduleDateTime).toISOString();

    (this.appointmentService as any).http?.put?.(`${(this.appointmentService as any).apiUrl}/appointments/${demo.id}/reschedule`, {
      newStartTime: newStart,
      status: 'RESCHEDULE_REQUESTED',
      notes: this.rescheduleReason || 'Reschedule requested by customer'
    }).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.activeRescheduleDemo.set(null);
        this.loadDemos();
      },
      error: (err: any) => {
        this.isSubmitting.set(false);
        this.rescheduleError.set(err.error?.message || 'Failed to reschedule. Please try another time slot.');
      }
    });
  }

  openCancelModal(demo: Appointment): void {
    this.activeCancelDemo.set(demo);
    this.cancelReason = 'Schedule conflict';
  }

  submitCancel(): void {
    const demo = this.activeCancelDemo();
    if (!demo) return;
    this.isSubmitting.set(true);

    this.appointmentService.cancelAppointment(demo.id, this.cancelReason).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        this.activeCancelDemo.set(null);
        this.loadDemos();
      },
      error: () => {
        this.isSubmitting.set(false);
        this.activeCancelDemo.set(null);
        this.loadDemos();
      }
    });
  }

  isConfirmed(status: string): boolean {
    return status === 'CONFIRMED' || status === 'ACCEPTED';
  }

  isPending(status: string): boolean {
    return status === 'PENDING' || status === 'REQUESTED';
  }

  isRescheduled(status: string): boolean {
    return status === 'RESCHEDULED' || status === 'RESCHEDULE_REQUESTED';
  }

  isPastOrCancelled(d: Appointment): boolean {
    if (d.status === 'CANCELLED' || d.status === 'REJECTED' || d.status === 'COMPLETED') return true;
    const dt = new Date(d.startTime || d.scheduledTime || '');
    return dt < new Date();
  }

  canCancel(status: string): boolean {
    return !['CANCELLED', 'REJECTED', 'COMPLETED'].includes(status);
  }

  canReschedule(status: string): boolean {
    return !['CANCELLED', 'REJECTED', 'COMPLETED'].includes(status);
  }

  formatPurpose(type?: string | null): string {
    if (!type || !type.trim()) {
      return 'Not specified';
    }
    switch (type) {
      case 'PRODUCT_DEMO': return 'PRODUCT DEMO';
      case 'PITCH_MEETING': return 'PITCH MEETING';
      case 'PARTNERSHIP_DISCUSSION': return 'RFP & PARTNERSHIP';
      case 'DUE_DILIGENCE': return 'DILIGENCE WALKTHROUGH';
      default: return type.replace(/_/g, ' ');
    }
  }

  formatStatus(status?: string | null): string {
    if (!status) return 'PENDING';
    if (status === 'ACCEPTED') return 'CONFIRMED';
    if (status === 'RESCHEDULED') return 'RESCHEDULED';
    if (status === 'RESCHEDULE_REQUESTED') return 'RESCHEDULE REQUESTED';
    return status;
  }

  getStatusBadgeClass(status: string): string {
    switch (status) {
      case 'CONFIRMED':
      case 'ACCEPTED':
        return 'bg-success-subtle text-success border border-success-subtle';
      case 'PENDING':
      case 'REQUESTED':
        return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
      case 'RESCHEDULED':
      case 'RESCHEDULE_REQUESTED':
        return 'bg-info-subtle text-info-emphasis border border-info-subtle';
      case 'CANCELLED':
      case 'REJECTED':
        return 'bg-danger-subtle text-danger border border-danger-subtle';
      case 'COMPLETED':
        return 'bg-secondary-subtle text-secondary border border-secondary-subtle';
      default:
        return 'bg-light text-navy border';
    }
  }
}
