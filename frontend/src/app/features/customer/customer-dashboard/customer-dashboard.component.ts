import { Component, OnInit, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { ProductService } from '../../../core/services/product.service';
import { StartupService } from '../../../core/services/startup.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { Product, CustomerEnquiry } from '../../../core/models/product.models';
import { Startup } from '../../../core/models/startup.models';
import { Appointment } from '../../../core/models/appointment.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-customer-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, InrCurrencyPipe, IstDatePipe, StatusBadgeComponent],
  template: `
    <div class="customer-workspace">
      <!-- Enterprise Procurement Hero Banner -->
      <div class="vb-surface vb-hero-banner-customer p-4 mb-4 position-relative overflow-hidden">
        <div class="d-flex flex-column flex-lg-row justify-content-between align-items-lg-center gap-3">
          <div>
            <div class="d-flex flex-wrap align-items-center gap-2 mb-2">
              <span class="vb-eyebrow mb-0">Enterprise Buyer &amp; Procurement Hub</span>
              @if (customerProfile()?.companyName) {
                <span class="badge bg-subtle text-navy border rounded-pill px-3 py-1 small d-inline-flex align-items-center gap-1">
                  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M3 21h18"></path><path d="M5 21V7l8-4v18"></path><path d="M19 21V11l-6-4"></path></svg>
                  {{ customerProfile()?.companyName }}
                </span>
              }
            </div>
            <h2 class="font-serif fw-bold text-navy mb-1">Vanakam, {{ authService.currentUser()?.fullName }}</h2>
            <p class="text-slate small mb-0">
              Evaluate vetted Indian B2B products, manage RFPs, schedule technical demos, and connect directly with founders
            </p>
          </div>

          <div class="d-flex flex-wrap gap-2">
            <a routerLink="/customer/startups" class="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-1">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              Explore Startups
            </a>
            <a routerLink="/customer/messages" class="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-1">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
              Founder Chats ({{ conversations().length }})
            </a>
            <a routerLink="/customer/products" class="btn btn-gold btn-sm d-inline-flex align-items-center gap-1">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M6 2L3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4z"></path><line x1="3" y1="6" x2="21" y2="6"></line><path d="M16 10a4 4 0 0 1-8 0"></path></svg>
              Discover Products
            </a>
          </div>
        </div>
      </div>

      @if (errorMessage()) {
        <div class="alert alert-danger border-0 rounded-3 shadow-sm p-3 mb-4 d-flex justify-content-between align-items-center small">
          <span>{{ errorMessage() }}</span>
          <button type="button" class="btn btn-sm btn-outline-danger rounded-pill px-3" (click)="loadData()">Retry</button>
        </div>
      }

      @if (isLoading()) {
        <div class="row g-3 mb-4">
          @for (i of [1,2,3,4]; track i) {
            <div class="col-md-6 col-xl-3"><div class="vb-skeleton" style="height: 96px;"></div></div>
          }
        </div>
      } @else {
        <!-- 4 Executive Customer KPI Cards -->
        <div class="row g-3 mb-4">
          <div class="col-md-6 col-xl-3">
            <div class="vb-surface p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-slate small fw-semibold d-block">Active RFPs &amp; Enquiries</span>
                <h3 class="fw-bold text-navy font-mono mb-1 mt-1">{{ enquiries().length }}</h3>
                <span class="small text-primary fw-medium">Direct Founder Response</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-amber">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect width="20" height="16" x="2" y="4" rx="2"/>
                  <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-slate small fw-semibold d-block">Saved Products</span>
                <h3 class="fw-bold text-gold font-mono mb-1 mt-1">{{ savedProducts().length }}</h3>
                <span class="small text-muted">Shortlisted for Team Review</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-rose">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-slate small fw-semibold d-block">Scheduled Demos</span>
                <h3 class="fw-bold text-navy font-mono mb-1 mt-1">{{ demos().length }}</h3>
                <span class="small text-success fw-medium">Live Product Walkthroughs</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-emerald">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="m22 8-6 4 6 4V8Z"/>
                  <rect width="14" height="12" x="2" y="6" rx="2"/>
                </svg>
              </div>
            </div>
          </div>

          <div class="col-md-6 col-xl-3">
            <div class="vb-surface p-3 h-100 d-flex align-items-center justify-content-between">
              <div>
                <span class="text-slate small fw-semibold d-block">Marketplace Solutions</span>
                <h3 class="fw-bold text-navy font-mono mb-1 mt-1">{{ marketplaceProducts().length }}</h3>
                <span class="small text-muted">Across {{ startups().length }} Indian Vendors</span>
              </div>
              <div class="vb-kpi-icon vb-kpi-icon-sapphire">
                <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M6 2 3 6v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V6l-3-4Z"/>
                  <path d="M3 6h18"/>
                  <path d="M16 10a4 4 0 0 1-8 0"/>
                </svg>
              </div>
            </div>
          </div>
        </div>

        <!-- Product Discovery Spotlight -->
        <div class="vb-surface p-4 mb-4">
          <div class="d-flex flex-column flex-sm-row justify-content-between align-items-sm-center gap-2 mb-3 pb-2 border-bottom">
            <div>
              <h4 class="font-serif fw-bold text-navy mb-0">Discover Enterprise Solutions</h4>
              <span class="text-slate small">Vetted software products from Indian startups with transparent INR pricing</span>
            </div>
            <a routerLink="/customer/products" class="btn btn-outline-navy btn-sm">
              Browse Full Catalog →
            </a>
          </div>

          @if (marketplaceProducts().length === 0) {
            <div class="vb-empty-state p-4 text-center">
              <p class="text-slate small mb-0">No B2B products listed yet.</p>
            </div>
          } @else {
            <div class="row g-3">
              @for (prod of marketplaceProducts().slice(0, 3); track prod.id) {
                <div class="col-md-4">
                  <div class="vb-subtle-card rounded-3 p-3 h-100 d-flex flex-column justify-content-between">
                    <div>
                      <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                        <span class="badge bg-subtle text-navy border rounded-pill px-2 py-1 small">{{ prod.categoryName || prod.category || 'SaaS' }}</span>
                        <button
                          type="button"
                          class="btn btn-sm p-1 border-0 bg-transparent text-gold"
                          (click)="toggleSaveProduct(prod)"
                          [title]="isSavedProduct(prod.id) ? 'Remove from shortlist' : 'Save to shortlist'">
                          <svg width="16" height="16" viewBox="0 0 24 24" [attr.fill]="isSavedProduct(prod.id) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
                        </button>
                      </div>
                      <h5 class="font-serif fw-bold text-navy mb-1">{{ prod.name }}</h5>
                      <div class="text-gold small fw-semibold mb-2">By {{ prod.startupName || 'Indian Startup' }}</div>
                      <p class="text-slate small mb-3">{{ prod.tagline || prod.description }}</p>
                    </div>

                    <div>
                      <div class="p-2 px-3 vb-subtle-card border rounded-3 mb-3 d-flex justify-content-between align-items-center small">
                        <span class="text-muted">{{ prod.pricingModel || 'Starting Price' }}:</span>
                        <strong class="text-navy font-mono">{{ (prod.startingPrice ?? prod.price ?? 0) | inrCurrency }}</strong>
                      </div>
                      <div class="d-flex gap-2">
                        <button type="button" class="btn btn-outline-navy btn-sm flex-grow-1" (click)="openEnquiryModal(prod)">
                          Enquire
                        </button>
                        <button type="button" class="btn btn-gold btn-sm flex-grow-1" (click)="openDemoModal(prod)">
                          Book Demo
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Two-Column Operations: Enquiries/Demos Table & Communication Rail -->
        <div class="row g-4">
          <div class="col-lg-8">
            <div class="vb-surface p-4 h-100">
              <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center gap-3 mb-3 pb-2 border-bottom">
                <div class="vb-segmented">
                  <button
                    type="button"
                    [class.active]="activeTab() === 'enquiries'"
                    (click)="activeTab.set('enquiries')">
                    My Enquiries ({{ enquiries().length }})
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill px-3 fw-semibold"
                    [ngClass]="activeTab() === 'demos' ? 'btn-navy' : 'btn-light border-0 text-slate'"
                    (click)="activeTab.set('demos')">
                    Product Demos ({{ demos().length }})
                  </button>
                  <button
                    type="button"
                    class="btn btn-sm rounded-pill px-3 fw-semibold"
                    [ngClass]="activeTab() === 'saved' ? 'btn-navy' : 'btn-light border-0 text-slate'"
                    (click)="activeTab.set('saved')">
                    Saved Shortlist ({{ savedProducts().length }})
                  </button>
                </div>

                <input
                  type="text"
                  class="form-control form-control-sm rounded-pill px-3"
                  style="max-width: 210px;"
                  placeholder="Filter enquiries..."
                  [(ngModel)]="searchTerm" />
              </div>

              @if (activeTab() === 'enquiries') {
                @if (filteredEnquiries().length === 0) {
                  <div class="vb-empty-state p-5 text-center">
                    <p class="text-slate small mb-2">You haven't sent any product RFPs or enquiries yet.</p>
                    <a routerLink="/customer/products" class="btn btn-outline-navy btn-sm rounded-pill px-4">Discover Products</a>
                  </div>
                } @else {
                  <div class="table-responsive">
                    <table class="table table-hover align-middle vb-table mb-0 small">
                      <thead>
                        <tr>
                          <th>Product & Vendor</th>
                          <th>My Enquiry Message</th>
                          <th>Status</th>
                          <th class="text-end">Sent (IST)</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (enq of filteredEnquiries(); track enq.id) {
                          <tr>
                            <td>
                              <div class="fw-bold text-navy">{{ enq.productName }}</div>
                              <div class="text-gold small fw-medium">{{ enq.startupName }}</div>
                            </td>
                            <td class="text-slate text-truncate" style="max-width: 260px;">{{ enq.message }}</td>
                            <td><app-status-badge [status]="enq.status || 'NEW'"></app-status-badge></td>
                            <td class="text-end text-slate">{{ enq.createdAt | istDate:'date' }}</td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              }

              @if (activeTab() === 'demos') {
                @if (demos().length === 0) {
                  <div class="vb-empty-state p-5 text-center">
                    <p class="text-slate small mb-2">No live product demonstrations scheduled yet.</p>
                    <a routerLink="/customer/products" class="btn btn-gold btn-sm rounded-pill px-4">Book a Product Demo</a>
                  </div>
                } @else {
                  <div class="table-responsive">
                    <table class="table table-hover align-middle vb-table mb-0 small">
                      <thead>
                        <tr>
                          <th>Solution / Host</th>
                          <th>Schedule (IST)</th>
                          <th>Status</th>
                          <th class="text-end">Demo Link</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (d of demos(); track d.id) {
                          <tr>
                            <td>
                              <div class="fw-bold text-navy">{{ d.startupName || d.title || 'Product Walkthrough' }}</div>
                              <div class="text-muted" style="font-size: 0.72rem;">Host: {{ d.recipientName || 'Founder Team' }}</div>
                            </td>
                            <td class="text-slate">{{ d.scheduledTime | istDate:'datetime' }}</td>
                            <td><app-status-badge [status]="d.status"></app-status-badge></td>
                            <td class="text-end">
                              @if (d.meetingLink) {
                                <a [href]="d.meetingLink" target="_blank" class="btn btn-outline-success btn-sm rounded-pill px-3 py-1">
                                  Join Demo ↗
                                </a>
                              } @else {
                                <a routerLink="/customer/demos" class="small text-navy fw-semibold text-decoration-none">Details →</a>
                              }
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              }

              @if (activeTab() === 'saved') {
                @if (savedProducts().length === 0) {
                  <div class="vb-empty-state p-5 text-center">
                    <p class="text-slate small mb-2">No saved products yet. Click the heart icon on any product above.</p>
                  </div>
                } @else {
                  <div class="table-responsive">
                    <table class="table table-hover align-middle vb-table mb-0 small">
                      <thead>
                        <tr>
                          <th>Product</th>
                          <th>Vendor</th>
                          <th>Pricing</th>
                          <th class="text-end">Action</th>
                        </tr>
                      </thead>
                      <tbody>
                        @for (sp of savedProducts(); track sp.id) {
                          <tr>
                            <td class="fw-bold text-navy">{{ sp.name }}</td>
                            <td class="text-gold fw-medium">{{ sp.startupName }}</td>
                            <td class="text-navy fw-semibold">{{ (sp.startingPrice ?? sp.price ?? 0) | inrCurrency }}</td>
                            <td class="text-end">
                              <button type="button" class="btn btn-gold btn-sm rounded-pill px-3 py-1" (click)="openDemoModal(sp)">
                                Book Demo
                              </button>
                            </td>
                          </tr>
                        }
                      </tbody>
                    </table>
                  </div>
                }
              }
            </div>
          </div>

          <!-- Right Rail: Procurement Profile & Founder Communications (4 cols) -->
          <div class="col-lg-4 d-flex flex-column gap-4">
            <div class="vb-surface p-4">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h5 class="font-serif fw-bold text-navy mb-0">Procurement Profile</h5>
                <a routerLink="/customer/profile" class="small text-gold fw-semibold text-decoration-none">Update →</a>
              </div>
              <div class="p-3 rounded-3 vb-subtle-card mb-3 small">
                <div class="fw-semibold text-navy">{{ customerProfile()?.companyName || 'Enterprise Partner' }}</div>
                <div class="text-slate mb-2">{{ customerProfile()?.jobTitle || 'Technology Buyer' }}</div>
                <div class="text-muted mb-1">Procurement Focus:</div>
                <div class="d-flex flex-wrap gap-1">
                  @for (tag of procurementTags(); track tag) {
                    <span class="badge bg-subtle text-navy border rounded-pill px-2 py-1">{{ tag }}</span>
                  }
                </div>
              </div>

              <!-- Vendor Categories Breakdown -->
              <div class="small">
                <div class="text-navy fw-semibold mb-2">Catalog by Category</div>
                @for (cat of categoryBreakdown(); track cat.name) {
                  <div class="mb-2">
                    <div class="d-flex justify-content-between text-slate mb-1">
                      <span>{{ cat.name }}</span>
                      <span class="fw-bold text-navy font-mono">{{ cat.count }}</span>
                    </div>
                    <div class="progress rounded-pill" style="height: 6px; background: var(--vb-bg-subtle);">
                      <div class="progress-bar rounded-pill" style="background: var(--vb-accent);" [style.width.%]="cat.percent"></div>
                    </div>
                  </div>
                }
              </div>
            </div>

            <!-- Recent Founder Messages -->
            <div class="vb-surface p-4">
              <div class="d-flex justify-content-between align-items-center mb-3">
                <h5 class="font-serif fw-bold text-navy mb-0">Founder Communication</h5>
                <a routerLink="/customer/messages" class="small text-gold fw-semibold text-decoration-none">Inbox →</a>
              </div>
              @if (conversations().length === 0) {
                <p class="text-slate small mb-3">Start a direct conversation with startup founders after submitting an enquiry or demo request.</p>
              } @else {
                <div class="d-flex flex-column gap-2 mb-3">
                  @for (conv of conversations().slice(0, 3); track conv.partnerId) {
                    <div class="p-2 px-3 rounded-3 border bg-light small">
                      <div class="d-flex justify-content-between fw-semibold text-navy">
                        <span>{{ conv.partnerName }}</span>
                        @if (conv.unreadCount > 0) {
                          <span class="badge bg-danger rounded-pill">{{ conv.unreadCount }}</span>
                        }
                      </div>
                      <div class="text-slate text-truncate">{{ conv.lastMessage }}</div>
                    </div>
                  }
                </div>
              }
              <a routerLink="/customer/messages" class="btn btn-outline-navy btn-sm w-100 rounded-pill">
                Open Messages Desk
              </a>
            </div>
          </div>
        </div>
      }

      <!-- Quick Enquiry Modal -->
      @if (activeProductForEnquiry) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 500px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="font-serif fw-bold text-navy mb-0">Request Quote: {{ activeProductForEnquiry.name }}</h5>
              <button type="button" class="btn-close" (click)="activeProductForEnquiry = null"></button>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Requirements & Seat Count</label>
              <textarea rows="3" class="form-control" [(ngModel)]="enquiryMessage" placeholder="Share deployment size, timeline, and custom SLA needs..."></textarea>
            </div>
            @if (modalFeedback()) {
              <div class="alert alert-success small py-2 mb-3">{{ modalFeedback() }}</div>
            }
            <div class="d-flex justify-content-end gap-2 pt-2 border-top">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="activeProductForEnquiry = null">Cancel</button>
              <button type="button" class="btn btn-gold py-2 px-4" (click)="submitEnquiry()" [disabled]="isSubmittingModal() || !enquiryMessage.trim()">
                {{ isSubmittingModal() ? 'Sending...' : 'Submit Enquiry' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Quick Book Demo Modal -->
      @if (activeProductForDemo) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 500px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="font-serif fw-bold text-navy mb-0">Book Live Demo: {{ activeProductForDemo.name }}</h5>
              <button type="button" class="btn-close" (click)="activeProductForDemo = null"></button>
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Preferred Date & Time (IST)</label>
              <input type="datetime-local" class="form-control" [(ngModel)]="demoDateTime" />
            </div>
            <div class="mb-3">
              <label class="form-label small fw-semibold text-navy">Technical Focus Notes</label>
              <input type="text" class="form-control" [(ngModel)]="demoNotes" placeholder="SSO, DPDP compliance, API throughput..." />
            </div>
            @if (modalFeedback()) {
              <div class="alert alert-success small py-2 mb-3">{{ modalFeedback() }}</div>
            }
            <div class="d-flex justify-content-end gap-2 pt-2 border-top">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="activeProductForDemo = null">Cancel</button>
              <button type="button" class="btn btn-gold py-2 px-4" (click)="submitDemo()" [disabled]="isSubmittingModal() || !demoDateTime">
                {{ isSubmittingModal() ? 'Scheduling...' : 'Schedule Walkthrough' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class CustomerDashboardComponent implements OnInit {
  authService = inject(AuthService);
  private http = inject(HttpClient);
  private productService = inject(ProductService);
  private startupService = inject(StartupService);
  private appointmentService = inject(AppointmentService);

  customerProfile = signal<any>(null);
  enquiries = signal<CustomerEnquiry[]>([]);
  savedProducts = signal<Product[]>([]);
  marketplaceProducts = signal<Product[]>([]);
  startups = signal<Startup[]>([]);
  demos = signal<Appointment[]>([]);
  conversations = signal<any[]>([]);

  isLoading = signal<boolean>(true);
  errorMessage = signal<string | null>(null);
  activeTab = signal<'enquiries' | 'demos' | 'saved'>('enquiries');
  searchTerm = '';

  activeProductForEnquiry: Product | null = null;
  enquiryMessage = '';
  activeProductForDemo: Product | null = null;
  demoDateTime = '';
  demoNotes = '';
  isSubmittingModal = signal(false);
  modalFeedback = signal<string | null>(null);

  filteredEnquiries = computed(() => {
    const q = this.searchTerm.trim().toLowerCase();
    return this.enquiries().filter(e =>
      !q ||
      (e.productName && e.productName.toLowerCase().includes(q)) ||
      (e.startupName && e.startupName.toLowerCase().includes(q)) ||
      (e.message && e.message.toLowerCase().includes(q))
    );
  });

  procurementTags = computed(() => {
    const raw = this.customerProfile()?.procurementInterests || 'Enterprise SaaS,AI Automation,Security';
    return raw.split(',').map((t: string) => t.trim()).filter(Boolean);
  });

  categoryBreakdown = computed(() => {
    const prods = this.marketplaceProducts();
    if (!prods.length) return [];
    const map = new Map<string, number>();
    for (const p of prods) {
      const cat = p.categoryName || p.category || p.pricingModel || 'SaaS';
      map.set(cat, (map.get(cat) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({
      name,
      count,
      percent: Math.round((count / prods.length) * 100)
    }));
  });

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      profile: this.http.get<any>(`${environment.apiUrl}/customer/profile`).pipe(catchError(() => of(null))),
      enquiries: this.productService.getCustomerEnquiries().pipe(catchError(() => of(null))),
      saved: this.productService.getSavedProducts().pipe(catchError(() => of(null))),
      products: this.productService.getPublicProducts(undefined, undefined, 0, 12).pipe(catchError(() => of(null))),
      startups: this.startupService.getPublicStartups(undefined, undefined, undefined, 0, 12).pipe(catchError(() => of(null))),
      demos: this.appointmentService.getMyAppointments().pipe(catchError(() => of(null))),
      conversations: this.http.get<any>(`${environment.apiUrl}/messages/conversations`).pipe(catchError(() => of(null)))
    }).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.profile?.success && res.profile.data) this.customerProfile.set(res.profile.data);
        if (res.enquiries?.success && res.enquiries.data) this.enquiries.set(res.enquiries.data);
        if (res.saved?.success && res.saved.data) this.savedProducts.set(res.saved.data);
        if (res.products?.success && res.products.data) this.marketplaceProducts.set(res.products.data.content || []);
        if (res.startups?.success && res.startups.data) this.startups.set(res.startups.data.content || []);
        if (res.demos?.success && res.demos.data) this.demos.set(res.demos.data);
        if (res.conversations?.success && res.conversations.data) this.conversations.set(res.conversations.data);
      },
      error: () => {
        this.isLoading.set(false);
        this.errorMessage.set('Could not load customer workspace data.');
      }
    });
  }

  isSavedProduct(productId: number): boolean {
    return this.savedProducts().some(p => p.id === productId);
  }

  toggleSaveProduct(prod: Product): void {
    if (this.isSavedProduct(prod.id)) {
      this.savedProducts.update(list => list.filter(p => p.id !== prod.id));
      this.productService.unsaveProduct(prod.id).subscribe();
    } else {
      this.savedProducts.update(list => [prod, ...list]);
      this.productService.saveProduct(prod.id).subscribe();
    }
  }

  openEnquiryModal(prod: Product): void {
    this.activeProductForEnquiry = prod;
    this.enquiryMessage = '';
    this.modalFeedback.set(null);
  }

  submitEnquiry(): void {
    if (!this.activeProductForEnquiry || !this.enquiryMessage.trim()) return;
    this.isSubmittingModal.set(true);
    this.productService.submitCustomerEnquiry(
      this.activeProductForEnquiry.id,
      this.enquiryMessage,
      this.activeProductForEnquiry.startupId
    ).subscribe({
      next: () => {
        this.isSubmittingModal.set(false);
        this.modalFeedback.set('✓ Enquiry submitted and founder notified!');
        this.loadData();
        setTimeout(() => (this.activeProductForEnquiry = null), 1200);
      },
      error: () => {
        this.isSubmittingModal.set(false);
      }
    });
  }

  openDemoModal(prod: Product): void {
    this.activeProductForDemo = prod;
    this.modalFeedback.set(null);
    const tomorrow = new Date(Date.now() + 86400000);
    tomorrow.setHours(11, 0, 0, 0);
    this.demoDateTime = tomorrow.toISOString().slice(0, 16);
    this.demoNotes = '';
  }

  submitDemo(): void {
    if (!this.activeProductForDemo || !this.demoDateTime) return;
    this.isSubmittingModal.set(true);
    const hostId = this.activeProductForDemo.founderId;
    this.appointmentService.createAppointment({
      hostUserId: hostId,
      recipientId: hostId || 1,
      startupId: this.activeProductForDemo.startupId,
      productId: this.activeProductForDemo.id,
      title: 'Product Demo: ' + this.activeProductForDemo.name,
      scheduledTime: new Date(this.demoDateTime).toISOString(),
      durationMinutes: 45,
      meetingType: 'PRODUCT_DEMO',
      notes: this.demoNotes || 'Enterprise demonstration request'
    }).subscribe({
      next: () => {
        this.isSubmittingModal.set(false);
        this.modalFeedback.set('✓ Demo appointment requested!');
        this.loadData();
        setTimeout(() => (this.activeProductForDemo = null), 1200);
      },
      error: () => {
        this.isSubmittingModal.set(false);
      }
    });
  }
}
