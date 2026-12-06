import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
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

      <!-- INLINE PRE-SELECTED / BOOK DEMO PANEL -->
      @if (showBookingModal()) {
        <div class="vb-surface p-4 mb-4 border" style="border-color: var(--vb-accent-border) !important;">
          <div class="d-flex justify-content-between align-items-start flex-wrap gap-2 pb-3 mb-3 border-bottom" style="border-color: var(--border-color) !important;">
            <div>
              <span class="vb-eyebrow">Schedule Demonstration</span>
              <h5 class="fw-bold text-navy mb-0">Request Product Demo or Meeting</h5>
              <p class="text-slate small mb-0">
                @if (startupLockedFromLink()) {
                  Startup preselected from catalog — confirm your preferred date, time slot (IST), and requirements.
                } @else {
                  Select a verified startup, preferred date, time slot (IST), and meeting scope.
                }
              </p>
            </div>
            <button type="button" class="btn-close" aria-label="Close" (click)="closeBookingModal()"></button>
          </div>

          @if (bookingSuccess()) {
            <div class="alert alert-success rounded-3 border-0 py-3">
              <div class="d-flex justify-content-between align-items-center flex-wrap gap-2">
                <div>
                  <h6 class="fw-bold mb-1">Demo Request Submitted!</h6>
                  <p class="small mb-0">Your meeting request has been saved and the founder has been notified.</p>
                </div>
                <button type="button" class="btn btn-sm btn-outline-success rounded-pill px-3" (click)="closeBookingModal()">
                  Done
                </button>
              </div>
            </div>
          } @else {
            @if (bookingError()) {
              <div class="alert alert-danger rounded-3 py-2 px-3 small mb-3">
                {{ bookingError() }}
              </div>
            }

            <form (ngSubmit)="submitBooking()">
              <div class="row g-3 mb-3">
                <!-- Startup (Preselected when navigated via Book Demo) -->
                <div class="col-md-6">
                  <div class="d-flex justify-content-between align-items-center mb-1">
                    <label class="form-label small fw-semibold text-navy mb-0">
                      Startup / Vendor <span class="text-danger">*</span>
                    </label>
                    @if (startupLockedFromLink()) {
                      <button
                        type="button"
                        class="btn btn-link btn-sm p-0 text-decoration-none small"
                        (click)="unlockStartupSelection()">
                        Change Startup
                      </button>
                    }
                  </div>

                  @if (startupLockedFromLink()) {
                    <div class="p-2 px-3 rounded-3 vb-subtle-card border d-flex align-items-center justify-content-between">
                      <div>
                        <div class="fw-semibold text-navy small">{{ preselectedStartupDisplay() }}</div>
                        <div class="text-muted" style="font-size: 0.72rem;">Preselected startup vendor</div>
                      </div>
                      <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill">Selected</span>
                    </div>
                  } @else {
                    <select
                      class="form-select rounded-3"
                      [(ngModel)]="bookStartupId"
                      name="startupId"
                      (change)="onStartupChange()"
                      required>
                      <option [ngValue]="null">-- Select Active Startup --</option>
                      @for (st of eligibleStartups(); track st.id) {
                        <option [ngValue]="st.id">{{ st.name }} ({{ st.industry || 'Tech' }})</option>
                      }
                    </select>
                  }
                </div>

                <!-- Product / Offering -->
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Product / Offering (Optional)</label>
                  <select class="form-select rounded-3" [(ngModel)]="bookProductId" name="productId">
                    <option [ngValue]="null">-- General Startup Walkthrough --</option>
                    @for (p of filteredProducts(); track p.id) {
                      <option [ngValue]="p.id">{{ p.name }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="row g-3 mb-3">
                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">Meeting Purpose <span class="text-danger">*</span></label>
                  <select class="form-select rounded-3" [(ngModel)]="bookPurpose" name="purpose">
                    <option value="PRODUCT_DEMO">Live Product Demonstration (45 min)</option>
                    <option value="PITCH_MEETING">Founder Architecture Overview (30 min)</option>
                    <option value="PARTNERSHIP_DISCUSSION">Enterprise Procurement &amp; SLA (45 min)</option>
                    <option value="DUE_DILIGENCE">Security &amp; Compliance Diligence (60 min)</option>
                  </select>
                </div>

                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">Preferred Date <span class="text-danger">*</span></label>
                  <input
                    type="date"
                    class="form-control rounded-3"
                    [(ngModel)]="bookDate"
                    name="bookDate"
                    [min]="minDate"
                    required />
                </div>

                <div class="col-md-4">
                  <label class="form-label small fw-semibold text-navy">Time Slot (IST) <span class="text-danger">*</span></label>
                  <select class="form-select rounded-3" [(ngModel)]="bookTimeSlot" name="bookTimeSlot" required>
                    @for (slot of timeSlots; track slot.value) {
                      <option [value]="slot.value">{{ slot.label }}</option>
                    }
                  </select>
                </div>
              </div>

              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy">Requirements / Notes for the Founder</label>
                <textarea
                  rows="3"
                  class="form-control rounded-3"
                  [(ngModel)]="bookNotes"
                  name="notes"
                  placeholder="Share your company context, integrations to preview, compliance needs, or team size..."></textarea>
              </div>

              <div class="d-flex justify-content-end gap-2 pt-2">
                <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="closeBookingModal()">
                  Cancel
                </button>
                <button
                  type="submit"
                  class="btn btn-gold rounded-pill px-4 fw-semibold"
                  [disabled]="(!bookStartupId && !bookHostFounderId) || !bookDate || !bookTimeSlot || isSubmitting()">
                  @if (isSubmitting()) {
                    <span class="spinner-border spinner-border-sm me-1" role="status"></span> Submitting...
                  } @else {
                    Confirm Demo Request
                  }
                </button>
              </div>
            </form>
          }
        </div>
      }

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
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  allDemos = signal<Appointment[]>([]);
  availableStartups = signal<Startup[]>([]);
  availableProducts = signal<Product[]>([]);

  isLoading = signal(true);
  isSubmitting = signal(false);
  activeTab = signal<FilterTab>('ALL');

  // Booking Panel State
  showBookingModal = signal(false);
  startupLockedFromLink = signal(false);
  bookingSuccess = signal(false);
  bookingError = signal<string | null>(null);
  bookStartupId: number | null = null;
  bookProductId: number | null = null;
  bookHostFounderId: number | null = null;
  bookCustomStartupName = '';
  bookPurpose = 'PRODUCT_DEMO';
  bookDate = '';
  bookTimeSlot = '11:30';
  bookNotes = '';
  minDate = '';
  minDateTime = '';

  readonly timeSlots = [
    { value: '10:00', label: '10:00 AM IST' },
    { value: '11:30', label: '11:30 AM IST' },
    { value: '14:00', label: '02:00 PM IST' },
    { value: '15:30', label: '03:30 PM IST' },
    { value: '17:00', label: '05:00 PM IST' }
  ];

  // Reschedule State
  activeRescheduleDemo = signal<Appointment | null>(null);
  rescheduleDateTime = '';
  rescheduleReason = '';
  rescheduleError = signal<string | null>(null);

  // Cancel State
  activeCancelDemo = signal<Appointment | null>(null);
  cancelReason = 'Cancelled by customer';

  eligibleStartups = computed(() =>
    this.availableStartups().filter(s => s.status !== 'INACTIVE')
  );

  preselectedStartupDisplay = computed(() => {
    if (this.bookStartupId) {
      const matched = this.availableStartups().find(s => s.id === Number(this.bookStartupId));
      if (matched) {
        return `${matched.name}${matched.industry ? ' (' + matched.industry + ')' : ''}`;
      }
    }
    return this.bookCustomStartupName || `Startup #${this.bookStartupId || ''}`;
  });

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
    const now = new Date();
    this.minDate = now.toISOString().slice(0, 10);
    this.minDateTime = now.toISOString().slice(0, 16);
    const tomorrow = new Date(Date.now() + 86400000);
    this.bookDate = tomorrow.toISOString().slice(0, 10);

    this.loadDemos();
    this.loadMetadata();

    this.route.queryParamMap.subscribe(params => {
      const startupIdRaw = params.get('startupId');
      const productIdRaw = params.get('productId');
      const founderIdRaw = params.get('founderId');
      const startupNameRaw = params.get('startupName') || '';
      const shouldOpen = params.get('schedule') === '1' || !!startupIdRaw || !!productIdRaw || !!founderIdRaw;
      if (shouldOpen) {
        const sId = startupIdRaw && Number(startupIdRaw) > 0 ? Number(startupIdRaw) : undefined;
        const pId = productIdRaw && Number(productIdRaw) > 0 ? Number(productIdRaw) : undefined;
        const fId = founderIdRaw && Number(founderIdRaw) > 0 ? Number(founderIdRaw) : undefined;
        this.openBookingModal(sId, pId, fId, startupNameRaw);
      }
    });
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
          const startups: Startup[] = res.data.content || res.data;
          this.availableStartups.set(startups);
          if (!this.bookStartupId && this.bookHostFounderId) {
            const matched = startups.find(s => s.founderId === this.bookHostFounderId && s.status !== 'INACTIVE');
            if (matched) {
              this.bookStartupId = matched.id;
            }
          }
        }
      }
    });

    this.productService.getPublicProducts().subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          const products: Product[] = res.data.content || res.data;
          this.availableProducts.set(products);
          if (!this.bookStartupId && this.bookProductId) {
            const prod = products.find(p => p.id === this.bookProductId);
            if (prod?.startupId) {
              this.bookStartupId = prod.startupId;
            }
          }
        }
      }
    });
  }

  openBookingModal(
    preselectedStartupId?: number,
    preselectedProductId?: number,
    preselectedFounderId?: number,
    preselectedStartupName?: string
  ): void {
    this.bookingSuccess.set(false);
    this.bookingError.set(null);
    this.bookStartupId = preselectedStartupId || null;
    this.bookProductId = preselectedProductId || null;
    this.bookHostFounderId = preselectedFounderId || null;
    this.bookCustomStartupName = preselectedStartupName || '';
    this.startupLockedFromLink.set(!!(preselectedStartupId || preselectedFounderId || preselectedStartupName));
    this.bookPurpose = 'PRODUCT_DEMO';
    this.bookTimeSlot = '11:30';
    this.bookNotes = '';

    const tomorrow = new Date(Date.now() + 86400000);
    this.bookDate = tomorrow.toISOString().slice(0, 10);
    this.showBookingModal.set(true);
  }

  unlockStartupSelection(): void {
    this.startupLockedFromLink.set(false);
    this.bookHostFounderId = null;
    this.bookCustomStartupName = '';
  }

  closeBookingModal(): void {
    this.showBookingModal.set(false);
    this.startupLockedFromLink.set(false);
    this.router.navigate([], { relativeTo: this.route, queryParams: {}, replaceUrl: true });
  }

  onStartupChange(): void {
    this.bookProductId = null;
    this.bookHostFounderId = null;
  }

  submitBooking(): void {
    if ((!this.bookStartupId && !this.bookHostFounderId) || !this.bookDate || !this.bookTimeSlot) {
      this.bookingError.set('Please choose a startup, preferred date, and IST time slot.');
      return;
    }

    const scheduledIsoLocal = `${this.bookDate}T${this.bookTimeSlot}:00`;
    const scheduledDate = new Date(`${this.bookDate}T${this.bookTimeSlot}:00+05:30`);
    if (isNaN(scheduledDate.getTime()) || scheduledDate <= new Date()) {
      this.bookingError.set('Please select a future date and time slot in IST.');
      return;
    }

    const st = this.availableStartups().find(s => s.id === Number(this.bookStartupId));
    const pr = this.availableProducts().find(p => p.id === Number(this.bookProductId));
    const resolvedHostId = st?.founderId || pr?.founderId || this.bookHostFounderId || undefined;

    const duplicate = this.allDemos().some(d => {
      if (d.status === 'CANCELLED' || d.status === 'REJECTED') return false;
      const sameTarget = (this.bookStartupId && d.startupId === Number(this.bookStartupId))
        || (resolvedHostId && d.hostUserId === resolvedHostId);
      if (!sameTarget) return false;
      const existingDt = new Date(d.startTime || d.scheduledTime || '');
      return !isNaN(existingDt.getTime()) && Math.abs(existingDt.getTime() - scheduledDate.getTime()) < 60000;
    });
    if (duplicate) {
      this.bookingError.set('You already have an active demo request for this startup at the selected slot.');
      return;
    }

    this.isSubmitting.set(true);
    this.bookingError.set(null);

    const startupLabel = st?.name || this.bookCustomStartupName || 'Startup';

    this.appointmentService.createAppointment({
      hostUserId: resolvedHostId,
      recipientId: resolvedHostId,
      startupId: this.bookStartupId ? Number(this.bookStartupId) : undefined,
      productId: this.bookProductId ? Number(this.bookProductId) : undefined,
      title: pr ? `Demo: ${pr.name} (${startupLabel})` : `Demo: ${startupLabel}`,
      appointmentType: this.bookPurpose as any,
      meetingType: this.bookPurpose,
      startTime: scheduledIsoLocal,
      scheduledTime: scheduledDate.toISOString(),
      durationMinutes: this.bookPurpose === 'DUE_DILIGENCE' ? 60 : (this.bookPurpose === 'PITCH_MEETING' ? 30 : 45),
      notes: this.bookNotes.trim() || 'Enterprise product demonstration & discussion'
    }).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        if (res.success) {
          this.bookingSuccess.set(true);
          this.loadDemos();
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
