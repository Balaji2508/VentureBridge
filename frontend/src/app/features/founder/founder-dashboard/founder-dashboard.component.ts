import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { AuthService } from '../../../core/services/auth.service';
import { StartupService } from '../../../core/services/startup.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { ProductService } from '../../../core/services/product.service';
import { PitchRequestService } from '../../../core/services/pitch-request.service';
import { PaymentService } from '../../../core/services/payment.service';
import { Startup } from '../../../core/models/startup.models';
import { Appointment } from '../../../core/models/appointment.models';
import { Product, CustomerEnquiry } from '../../../core/models/product.models';
import { PitchRequest } from '../../../core/models/pitch-request.models';
import { SubscriptionOverview } from '../../../core/models/payment.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { StatutoryVerificationModalComponent } from '../../../shared/components/statutory-verification-modal/statutory-verification-modal.component';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-founder-dashboard',
  standalone: true,
  imports: [
    CommonModule,
    FormsModule,
    RouterModule,
    InrCurrencyPipe,
    IstDatePipe,
    StatutoryVerificationModalComponent,
    StatusBadgeComponent
  ],
  template: `
    <div class="founder-workspace">
      <!-- Executive Page Header -->
      <div class="vb-page-header">
        <div>
          <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
            <span class="vb-eyebrow mb-0">Founder Command Center</span>
            @if (subscriptionOverview()?.hasActiveSubscription && subscriptionOverview()?.subscription?.plan; as plan) {
              <span class="badge-gold-subtle" style="font-size: 0.68rem;">
                {{ plan.name }}
              </span>
            }
          </div>
          <h1 class="vb-page-title">Welcome back, {{ authService.currentUser()?.fullName }}</h1>
          <p class="vb-page-subtitle">
            Track startup growth, investor deal flow, product traction, fundraising readiness, and statutory compliance
          </p>
        </div>

        <div class="d-flex flex-wrap gap-2">
          <a routerLink="/founder/startups" class="btn btn-outline-navy btn-sm">My Ventures</a>
          <a routerLink="/founder/pitch-deck" class="btn btn-outline-navy btn-sm">Pitch Desk</a>
          <a routerLink="/founder/subscription" class="btn btn-gold btn-sm">Subscription (INR)</a>
        </div>
      </div>

      <!-- Error Alert -->
      @if (errorMessage()) {
        <div class="alert alert-danger border rounded-3 p-3 mb-4 d-flex justify-content-between align-items-center small">
          <span>{{ errorMessage() }}</span>
          <button type="button" class="btn btn-sm btn-outline-danger" (click)="loadData()">Retry</button>
        </div>
      }

      <!-- Loading State -->
      @if (isLoading()) {
        <div class="row g-3 mb-4">
          @for (n of [1, 2, 3, 4]; track n) {
            <div class="col-md-6 col-xl-3">
              <div class="vb-surface p-3" style="height: 108px;">
                <div class="vb-skeleton mb-2" style="width: 55%; height: 14px;"></div>
                <div class="vb-skeleton mb-2" style="width: 40%; height: 26px;"></div>
                <div class="vb-skeleton" style="width: 65%; height: 12px;"></div>
              </div>
            </div>
          }
        </div>
      } @else {
        <!-- 4 Executive KPI Cards -->
        <div class="row g-3 mb-4">
          <div class="col-md-6 col-xl-3">
            <div class="vb-surface vb-dash-card-hover p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-muted small fw-medium d-block">Ventures &amp; Compliance</span>
                <h3 class="fw-bold text-navy mb-1 mt-1 tabular-nums">{{ verifiedCount() }} / {{ startups().length }}</h3>
                <span class="small text-success fw-medium tabular-nums">{{ verificationPercentage() }}% MCA Verified</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-emerald">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>
                  <path d="m9 12 2 2 4-4"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface vb-dash-card-hover p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-muted small fw-medium d-block">Capital Target (INR)</span>
                <h3 class="fw-bold text-gold mb-1 mt-1 tabular-nums">{{ totalCapitalRequired() | inrCurrency }}</h3>
                <span class="small text-muted tabular-nums">Valuation: {{ totalValuation() | inrCurrency }}</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-gold">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <polyline points="22 7 13.5 15.5 8.5 10.5 2 17"/>
                  <polyline points="16 7 22 7 22 13"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface vb-dash-card-hover p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-muted small fw-medium d-block">Investor Connections</span>
                <h3 class="fw-bold text-navy mb-1 mt-1 tabular-nums">{{ pitchRequests().length + appointments().length }}</h3>
                <span class="small text-primary fw-medium tabular-nums">
                  {{ pendingPitchCount() }} Pending Pitches &middot; {{ appointments().length }} Meets
                </span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-sapphire">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect width="18" height="18" x="3" y="4" rx="2"/>
                  <path d="M16 2v4M8 2v4M3 10h18"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface vb-dash-card-hover p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-muted small fw-medium d-block">Products &amp; Buyer Leads</span>
                <h3 class="fw-bold text-navy mb-1 mt-1 tabular-nums">{{ products().length }} <span class="fs-6 text-muted fw-normal">Tools</span></h3>
                <span class="small text-slate tabular-nums">{{ enquiries().length }} Enterprise Enquiries</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-navy">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="m7.5 4.27 9 5.15"/>
                  <path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/>
                  <path d="m3.3 7 8.7 5 8.7-5"/>
                  <path d="M12 22V12"/>
                </svg>
              </div>
            </div>
          </div>
        </div>

        <!-- Statutory Verification Callout Banner -->
        @if (unverifiedStartup()) {
          <div class="statutory-verification-alert p-3 p-md-4 mb-4 d-flex flex-column flex-md-row align-items-md-center justify-content-between gap-3">
            <div class="d-flex align-items-start gap-3">
              <div class="vb-kpi-icon vb-kpi-icon-gold mt-1">
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/></svg>
              </div>
              <div>
                <div class="d-flex align-items-center gap-2 mb-1">
                  <h6 class="fw-bold text-navy mb-0">
                    Statutory Verification Needed for &ldquo;{{ unverifiedStartup()?.name }}&rdquo;
                  </h6>
                  <app-status-badge [status]="unverifiedStartup()?.verificationStatus"></app-status-badge>
                </div>
                <p class="text-slate small mb-0">
                  @if (unverifiedStartup()?.rejectionReason) {
                    <span class="text-danger fw-semibold me-2">Reviewer Note: {{ unverifiedStartup()?.rejectionReason }}</span>
                  }
                  Submit valid MCA CIN/LLPIN and Company PAN documentation to publish fundraising rounds and unlock institutional investors.
                </p>
              </div>
            </div>
            <button type="button" class="btn btn-gold btn-sm flex-shrink-0" (click)="selectedStartupForVerification = unverifiedStartup()">
              Submit Documents
            </button>
          </div>
        }

        <!-- Two-Column Workspace -->
        <div class="row g-4">
          <!-- Primary Left Workspace (8 cols) -->
          <div class="col-lg-8 d-flex flex-column gap-4">
            <!-- Startup Ventures Portfolio -->
            <div class="vb-surface p-4">
              <div class="d-flex justify-content-between align-items-center mb-3 pb-2 border-bottom">
                <div>
                  <h5 class="fw-semibold text-navy mb-0">My Startup Ventures</h5>
                  <span class="text-slate small">MCA verification status, valuation, and fundraising targets</span>
                </div>
                <a routerLink="/founder/startups" class="btn btn-outline-navy btn-sm">
                  Manage Startups →
                </a>
              </div>

              @if (startups().length === 0) {
                <div class="vb-empty-state">
                  <div class="vb-kpi-icon vb-kpi-icon-gold mx-auto mb-3">
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/></svg>
                  </div>
                  <h5 class="fw-semibold text-navy mb-1">Register Your First Indian Venture</h5>
                  <p class="text-slate small mb-3">Showcase your startup profile to accredited angel networks and enterprise buyers.</p>
                  <a routerLink="/founder/startups" class="btn btn-gold btn-sm">Create Startup Profile</a>
                </div>
              } @else {
                <div class="row g-3">
                  @for (st of startups(); track st.id) {
                    <div class="col-md-6">
                      <div class="vb-subtle-card border rounded-3 p-3 h-100 d-flex flex-column justify-content-between">
                        <div>
                          <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                            <span class="badge vb-elevated-card text-navy border px-2 py-1 rounded-pill" style="font-size: 0.7rem;">{{ st.industry }}</span>
                            <app-status-badge [status]="st.verificationStatus"></app-status-badge>
                          </div>

                          <h5 class="fw-bold text-navy mb-1">{{ st.name }}</h5>
                          <p class="text-slate small mb-3">{{ st.shortDescription }}</p>

                          <div class="vb-elevated-card border rounded-3 p-3 mb-3 small">
                            <div class="d-flex justify-content-between mb-1">
                              <span class="text-muted">Stage:</span>
                              <span class="text-navy fw-semibold">{{ st.fundingStage || 'Seed' }}</span>
                            </div>
                            <div class="d-flex justify-content-between mb-1">
                              <span class="text-muted">Target Raise:</span>
                              <span class="text-gold fw-bold">{{ st.fundingAmountRequired | inrCurrency }}</span>
                            </div>
                            <div class="d-flex justify-content-between mb-1">
                              <span class="text-muted">CIN / LLPIN:</span>
                              <span class="font-monospace text-navy">{{ st.cinLlpin || 'Pending' }}</span>
                            </div>
                            <div class="d-flex justify-content-between">
                              <span class="text-muted">Company PAN:</span>
                              <span class="font-monospace text-navy">{{ st.companyPan || 'Pending' }}</span>
                            </div>
                          </div>
                        </div>

                        <div class="d-flex justify-content-between align-items-center border-top pt-3 gap-2">
                          <a [routerLink]="['/founder/verification', st.id]" class="small fw-semibold text-navy text-decoration-none">
                            Compliance Audit ↗
                          </a>
                          <button
                            type="button"
                            class="btn btn-outline-navy btn-sm rounded-pill px-3"
                            (click)="selectedStartupForVerification = st">
                            {{ st.verificationStatus === 'VERIFIED' ? 'Update Docs' : 'Verify Entity' }}
                          </button>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>

            <!-- Interactive Deal Desk & Appointments Panel -->
            <div class="vb-dash-card p-4">
              <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3 pb-2 border-bottom">
                <div class="btn-group rounded-pill p-1 bg-light border" role="group">
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill px-3 fw-semibold"
                    [ngClass]="activeDeskTab() === 'appointments' ? 'btn-navy' : 'btn-light border-0 text-slate'"
                    (click)="activeDeskTab.set('appointments')">
                    Appointments ({{ appointments().length }})
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill px-3 fw-semibold"
                    [ngClass]="activeDeskTab() === 'pitches' ? 'btn-navy' : 'btn-light border-0 text-slate'"
                    (click)="activeDeskTab.set('pitches')">
                    Pitch Requests ({{ pitchRequests().length }})
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill px-3 fw-semibold"
                    [ngClass]="activeDeskTab() === 'enquiries' ? 'btn-navy' : 'btn-light border-0 text-slate'"
                    (click)="activeDeskTab.set('enquiries')">
                    Buyer Enquiries ({{ enquiries().length }})
                  </button>
                </div>

                <input
                  type="text"
                  class="form-control form-control-sm rounded-pill px-3"
                  style="max-width: 220px;"
                  placeholder="Filter activity..."
                  [(ngModel)]="tableSearch" />
              </div>

              <!-- Appointments Tab -->
              @if (activeDeskTab() === 'appointments') {
                @if (filteredAppointments().length === 0) {
                  <div class="vb-empty-state p-4 text-center">
                    <p class="text-slate small mb-2">No pitch or demo appointments matching your search.</p>
                    <a routerLink="/founder/appointments" class="btn btn-outline-navy btn-sm rounded-pill px-3">Open Calendar</a>
                  </div>
                } @else {
                  <div class="table-responsive">
                    <table class="table table-hover align-middle vb-table mb-0 small">
                      <thead>
                        <tr>
                          <th>Requester</th>
                          <th>Venture</th>
                          <th>Schedule (IST)</th>
                          <th>Status</th>
                          <th class="text-end">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (apt of filteredAppointments(); track apt.id) {
                          <tr>
                            <td>
                              <div class="fw-bold text-navy">{{ apt.requesterName }}</div>
                              <div class="text-muted" style="font-size: 0.72rem;">{{ apt.meetingType }}</div>
                            </td>
                            <td class="text-navy fw-medium">{{ apt.startupName || 'VentureBridge' }}</td>
                            <td class="text-slate">{{ apt.scheduledTime | istDate:'datetime' }}</td>
                            <td><app-status-badge [status]="apt.status"></app-status-badge></td>
                            <td class="text-end">
                              @if (apt.status === 'REQUESTED' || apt.status === 'PENDING') {
                                <button type="button" class="btn btn-gold btn-sm py-1 px-3" (click)="confirmMeeting(apt.id)">
                                  Confirm
                                </button>
                              } @else if (apt.meetingLink) {
                                <a [href]="apt.meetingLink" target="_blank" class="btn btn-outline-navy btn-sm py-1 px-3 rounded-pill">
                                  Join ↗
                                </a>
                              } @else {
                                <span class="text-muted">Scheduled</span>
                              }
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              }

              <!-- Pitch Requests Tab -->
              @if (activeDeskTab() === 'pitches') {
                @if (filteredPitchRequests().length === 0) {
                  <div class="vb-empty-state p-4 text-center">
                    <p class="text-slate small mb-2">No institutional investor pitch requests found yet.</p>
                    <a routerLink="/founder/investors" class="btn btn-outline-navy btn-sm rounded-pill px-3">Discover Investors</a>
                  </div>
                } @else {
                  <div class="table-responsive">
                    <table class="table table-hover align-middle vb-table mb-0 small">
                      <thead>
                        <tr>
                          <th>Investor & Firm</th>
                          <th>Startup</th>
                          <th>Ticket Range</th>
                          <th>Status</th>
                          <th class="text-end">Desk</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (req of filteredPitchRequests(); track req.id) {
                          <tr>
                            <td>
                              <div class="fw-bold text-navy">{{ req.investorName }}</div>
                              <div class="text-muted" style="font-size: 0.72rem;">{{ req.investorFirm || 'Angel Syndicate' }}</div>
                            </td>
                            <td class="fw-medium text-navy">{{ req.startupName }}</td>
                            <td><span class="badge bg-light text-navy border font-monospace">{{ req.investmentRange || 'TBD' }}</span></td>
                            <td><app-status-badge [status]="req.status"></app-status-badge></td>
                            <td class="text-end">
                              <a routerLink="/founder/pitch-deck" class="btn btn-outline-navy btn-sm py-1 px-3 rounded-pill">
                                Open Desk →
                              </a>
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              }

              <!-- Enquiries Tab -->
              @if (activeDeskTab() === 'enquiries') {
                @if (enquiries().length === 0) {
                  <div class="vb-empty-state p-4 text-center">
                    <p class="text-slate small mb-2">No enterprise customer enquiries received yet.</p>
                    <a routerLink="/founder/products" class="btn btn-outline-navy btn-sm rounded-pill px-3">Manage Product Catalog</a>
                  </div>
                } @else {
                  <div class="table-responsive">
                    <table class="table table-hover align-middle vb-table mb-0 small">
                      <thead>
                        <tr>
                          <th>Buyer</th>
                          <th>Product / Venture</th>
                          <th>Message</th>
                          <th>Status</th>
                          <th>Date (IST)</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (enq of enquiries(); track enq.id) {
                          <tr>
                            <td>
                              <div class="fw-bold text-navy">{{ enq.customerName }}</div>
                              <div class="text-muted" style="font-size: 0.72rem;">{{ enq.customerEmail }}</div>
                            </td>
                            <td>
                              <div class="fw-medium text-navy">{{ enq.productName }}</div>
                              <small class="text-gold">{{ enq.startupName }}</small>
                            </td>
                            <td class="text-slate text-truncate" style="max-width: 220px;">{{ enq.message }}</td>
                            <td><app-status-badge [status]="enq.status"></app-status-badge></td>
                            <td class="text-slate">{{ enq.createdAt | istDate:'date' }}</td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              }
            </div>
          </div>

          <!-- Secondary Right Rail (4 cols) -->
          <div class="col-lg-4 d-flex flex-column gap-4">
            <!-- Fundraising & Deal Readiness Chart -->
            <div class="vb-surface p-4">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h5 class="font-serif fw-bold text-navy mb-0">Fundraising Readiness</h5>
                <span class="badge-gold-subtle font-mono">{{ verificationPercentage() }}%</span>
              </div>

              <!-- Visual Progress Bars (Pitch & Compliance Pipeline) -->
              <div class="d-flex flex-column gap-3 small">
                <div>
                  <div class="d-flex justify-content-between mb-1">
                    <span class="text-navy fw-semibold">MCA Statutory Verification</span>
                    <span class="text-success fw-bold font-mono">{{ verifiedCount() }}/{{ startups().length }}</span>
                  </div>
                  <div class="progress rounded-pill" style="height: 8px; background: var(--vb-bg-subtle);">
                    <div class="progress-bar bg-success rounded-pill" [style.width.%]="verificationPercentage()"></div>
                  </div>
                </div>

                <div>
                  <div class="d-flex justify-content-between mb-1">
                    <span class="text-navy fw-semibold">Pitch Requests Accepted</span>
                    <span class="text-gold fw-bold font-mono">{{ acceptedPitchCount() }}/{{ pitchRequests().length || 0 }}</span>
                  </div>
                  <div class="progress rounded-pill" style="height: 8px; background: var(--vb-bg-subtle);">
                    <div class="progress-bar rounded-pill" style="background: var(--vb-accent);" [style.width.%]="pitchAcceptanceRate()"></div>
                  </div>
                </div>

                <div>
                  <div class="d-flex justify-content-between mb-1">
                    <span class="text-navy fw-semibold">Active Product Offerings</span>
                    <span class="text-navy fw-bold font-mono">{{ products().length }} Published</span>
                  </div>
                  <div class="progress rounded-pill" style="height: 8px; background: var(--vb-bg-subtle);">
                    <div class="progress-bar rounded-pill" style="background: #3B82F6;" [style.width.%]="products().length > 0 ? 100 : 15"></div>
                  </div>
                </div>
              </div>

              <div class="mt-4 pt-3 border-top d-grid gap-2">
                <a routerLink="/founder/fundraising" class="btn btn-outline-navy btn-sm">
                  Open Fundraising Room →
                </a>
                <a routerLink="/founder/investors" class="btn btn-pill-subtle btn-sm justify-content-center">
                  Discover Active Investors
                </a>
              </div>
            </div>

            <!-- Live Subscription Snapshot -->
            <div class="vb-surface vb-subtle-card p-4">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <h5 class="font-serif fw-bold text-navy mb-0">Membership Status</h5>
                @if (subscriptionOverview(); as ov) {
                  <app-status-badge [status]="ov.effectiveStatus"></app-status-badge>
                }
              </div>

              @if (subscriptionOverview()?.hasActiveSubscription && subscriptionOverview()?.subscription; as sub) {
                <div class="p-3 vb-elevated-card border rounded-3 mb-3">
                  <div class="d-flex justify-content-between align-items-baseline mb-1">
                    <strong class="text-navy">{{ sub.plan.name }}</strong>
                    <span class="fw-bold text-gold">{{ sub.plan.priceInr | inrCurrency }}<small class="text-muted fw-normal">/mo</small></span>
                  </div>
                  <div class="text-slate small mb-1">Billing: {{ sub.billingCycle }}</div>
                  <div class="text-success small fw-medium">Valid until {{ sub.endDate | istDate:'date' }}</div>
                </div>
              } @else {
                <p class="text-slate small mb-3">
                  Activate a Growth or Premium founder tier to unlock full investor discovery and diligence vaults.
                </p>
              }

              <a routerLink="/founder/subscription" class="btn btn-gold btn-sm w-100 rounded-pill">
                Manage Subscription & GST Invoices
              </a>
            </div>
          </div>
        </div>
      }

      <!-- Verification Modal Component -->
      @if (selectedStartupForVerification) {
        <app-statutory-verification-modal
          [startup]="selectedStartupForVerification"
          (close)="selectedStartupForVerification = null"
          (verified)="onStartupVerified($event)">
        </app-statutory-verification-modal>
      }
    </div>
  `
})
export class FounderDashboardComponent implements OnInit {
  authService = inject(AuthService);
  private startupService = inject(StartupService);
  private appointmentService = inject(AppointmentService);
  private productService = inject(ProductService);
  private pitchRequestService = inject(PitchRequestService);
  private paymentService = inject(PaymentService);

  startups = signal<Startup[]>([]);
  appointments = signal<Appointment[]>([]);
  products = signal<Product[]>([]);
  enquiries = signal<CustomerEnquiry[]>([]);
  pitchRequests = signal<PitchRequest[]>([]);
  subscriptionOverview = signal<SubscriptionOverview | null>(null);

  isLoading = signal<boolean>(true);
  errorMessage = signal<string | null>(null);
  activeDeskTab = signal<'appointments' | 'pitches' | 'enquiries'>('appointments');
  tableSearch = '';

  selectedStartupForVerification: Startup | null = null;

  verifiedCount = computed(() => this.startups().filter(s => s.verificationStatus === 'VERIFIED').length);
  verificationPercentage = computed(() => {
    const total = this.startups().length;
    return total > 0 ? Math.round((this.verifiedCount() / total) * 100) : 0;
  });

  totalCapitalRequired = computed(() =>
    this.startups().reduce((sum, s) => sum + Number(s.fundingAmountRequired || 0), 0)
  );
  totalValuation = computed(() =>
    this.startups().reduce((sum, s) => sum + Number(s.valuation || 0), 0)
  );

  pendingPitchCount = computed(() => this.pitchRequests().filter(p => p.status === 'PENDING').length);
  acceptedPitchCount = computed(() => this.pitchRequests().filter(p => p.status === 'ACCEPTED' || p.status === 'COMPLETED').length);
  pitchAcceptanceRate = computed(() => {
    const total = this.pitchRequests().length;
    return total > 0 ? Math.round((this.acceptedPitchCount() / total) * 100) : 0;
  });

  filteredAppointments = computed(() => {
    const q = this.tableSearch.trim().toLowerCase();
    return this.appointments().filter(a =>
      !q ||
      (a.requesterName && a.requesterName.toLowerCase().includes(q)) ||
      (a.startupName && a.startupName.toLowerCase().includes(q)) ||
      (a.status && a.status.toLowerCase().includes(q))
    );
  });

  filteredPitchRequests = computed(() => {
    const q = this.tableSearch.trim().toLowerCase();
    return this.pitchRequests().filter(r =>
      !q ||
      (r.investorName && r.investorName.toLowerCase().includes(q)) ||
      (r.investorFirm && r.investorFirm.toLowerCase().includes(q)) ||
      (r.startupName && r.startupName.toLowerCase().includes(q))
    );
  });

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      startups: this.startupService.getMyStartups().pipe(catchError(() => of(null))),
      appointments: this.appointmentService.getMyAppointments().pipe(catchError(() => of(null))),
      products: this.productService.getFounderProducts().pipe(catchError(() => of(null))),
      enquiries: this.productService.getFounderEnquiries().pipe(catchError(() => of(null))),
      pitches: this.pitchRequestService.getFounderPitchRequests().pipe(catchError(() => of(null))),
      subscription: this.paymentService.getSubscriptionOverview().pipe(catchError(() => of(null)))
    }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.startups?.success && res.startups.data) this.startups.set(res.startups.data);
        if (res.appointments?.success && res.appointments.data) this.appointments.set(res.appointments.data);
        if (res.products?.success && res.products.data) this.products.set(res.products.data);
        if (res.enquiries?.success && res.enquiries.data) this.enquiries.set(res.enquiries.data);
        if (res.pitches?.success && res.pitches.data) this.pitchRequests.set(res.pitches.data);
        if (res.subscription?.success && res.subscription.data) this.subscriptionOverview.set(res.subscription.data);
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set('Could not fetch founder workspace telemetry. Please try again.');
      }
    });
  }

  unverifiedStartup(): Startup | null {
    return this.startups().find(s => s.verificationStatus !== 'VERIFIED') || null;
  }

  onStartupVerified(updated: Startup): void {
    this.startups.update(list => list.map(s => s.id === updated.id ? updated : s));
    this.loadData();
  }

  confirmMeeting(id: number): void {
    this.appointmentService.confirmAppointment(id, 'https://meet.google.com/vb-pitch-' + id).subscribe({
      next: () => this.loadData()
    });
  }
}
