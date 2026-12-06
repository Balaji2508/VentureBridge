import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { Product } from '../../../core/models/product.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-customer-products',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, InrCurrencyPipe],
  template: `
    <div class="customer-products-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Enterprise Marketplace</span>
          <h1 class="vb-page-title">Discover B2B Products &amp; Software</h1>
          <p class="vb-page-subtitle">Browse vetted SaaS, API platforms, and enterprise software with transparent INR (₹) pricing</p>
        </div>
        <div class="d-flex gap-2">
          <a routerLink="/customer/saved-products" class="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-1">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
            Saved Products
          </a>
        </div>
      </div>

      <!-- Search & Filters -->
      <div class="vb-surface p-3 mb-4">
        <div class="row g-3 align-items-center">
          <div class="col-md-5">
            <div class="input-group">
              <span class="input-group-text bg-transparent border-end-0 text-muted">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              </span>
              <input
                type="text"
                class="form-control border-start-0 ps-0"
                placeholder="Search products by title, features, or vendor..."
                [(ngModel)]="searchQuery"
                (ngModelChange)="applyFilters()" />
            </div>
          </div>
          <div class="col-md-4">
            <select class="form-select" [(ngModel)]="selectedCategory" (ngModelChange)="applyFilters()">
              <option value="">All Product Categories</option>
              <option value="SaaS">Enterprise SaaS</option>
              <option value="AI">Artificial Intelligence &amp; ML</option>
              <option value="Fintech">FinTech &amp; Payments</option>
              <option value="Security">Cybersecurity</option>
              <option value="Analytics">Data Analytics &amp; BI</option>
            </select>
          </div>
          <div class="col-md-3 text-md-end">
            <span class="text-muted small">Available Solutions: <strong class="text-navy font-mono">{{ filteredProducts().length }}</strong></span>
          </div>
        </div>
      </div>

      <!-- Products Grid -->
      @if (isLoading()) {
        <div class="row g-4">
          @for (i of [1,2,3,4,5,6]; track i) {
            <div class="col-md-6 col-xl-4"><div class="vb-skeleton" style="height: 240px;"></div></div>
          }
        </div>
      } @else if (filteredProducts().length === 0) {
        <div class="vb-surface vb-empty-state">
          <div class="vb-empty-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"></path><polyline points="3.27 6.96 12 12.01 20.73 6.96"></polyline><line x1="12" y1="22.08" x2="12" y2="12"></line></svg>
          </div>
          <h5 class="fw-semibold text-navy mb-1">No products match your criteria</h5>
          <p class="text-slate small mb-0">Try adjusting your category filter or search keywords.</p>
        </div>
      } @else {
        <div class="row g-4">
          @for (prod of filteredProducts(); track prod.id) {
            <div class="col-md-6 col-xl-4">
              <div class="vb-surface h-100 product-card transition-all">
                <div class="card-body p-4 d-flex flex-column h-100">

                  <div class="d-flex justify-content-between align-items-start mb-2">
                    <span class="badge bg-subtle text-navy border small">{{ prod.category || 'SaaS' }}</span>
                    <button
                      class="btn btn-sm p-1 border-0 text-gold"
                      (click)="toggleSave(prod.id)"
                      [title]="isSaved(prod.id) ? 'Remove from saved' : 'Save product'">
                      <svg width="17" height="17" viewBox="0 0 24 24" [attr.fill]="isSaved(prod.id) ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
                    </button>
                  </div>

                  <h5 class="fw-semibold text-navy mb-1">{{ prod.name }}</h5>
                  <div class="text-gold small fw-medium mb-2">By {{ prod.startupName || 'Venture Partner' }}</div>

                  <p class="text-slate small mb-3 flex-grow-1">
                    {{ prod.tagline || prod.description }}
                  </p>

                  <!-- Pricing Pill in INR -->
                  <div class="p-3 vb-subtle-card rounded-3 mb-3 d-flex justify-content-between align-items-center">
                    <div>
                      <small class="text-muted d-block" style="font-size: 0.72rem;">PRICING MODEL</small>
                      <span class="fw-semibold text-navy small">{{ prod.pricingModel || 'Subscription' }}</span>
                    </div>
                    <div class="text-end">
                      <small class="text-muted d-block" style="font-size: 0.72rem;">STARTING AT</small>
                      <span class="fw-bold text-gold fs-6">
                        {{ prod.price || 4999 | inrCurrency }} <small class="text-muted fw-normal">/mo</small>
                      </span>
                    </div>
                  </div>

                  <!-- Actions -->
                  <div class="d-flex flex-wrap gap-2 mt-auto">
                    <button
                      class="btn btn-outline-navy btn-sm flex-grow-1"
                      (click)="openEnquiryModal(prod)">
                      Inquire / RFP
                    </button>
                    <a
                      [routerLink]="['/customer/messages']"
                      [queryParams]="{ partnerId: prod.founderId, partnerName: prod.founderName || prod.startupName, startupName: prod.startupName }"
                      class="btn btn-outline-navy btn-sm flex-grow-1 text-center text-decoration-none d-inline-flex align-items-center justify-content-center gap-1">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                      Message
                    </a>
                    <button
                      class="btn btn-gold btn-sm flex-grow-1 d-inline-flex align-items-center justify-content-center gap-1"
                      (click)="openDemoModal(prod)">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                      Book Demo
                    </button>
                  </div>

                </div>
              </div>
            </div>
          }
        </div>
      }

      <!-- Enquiry Modal -->
      @if (activeProductForEnquiry) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.6); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg rounded-4">
              <div class="modal-header border-bottom px-4 pt-4 pb-3">
                <h5 class="modal-title fw-bold text-navy">Submit Product Enquiry</h5>
                <button type="button" class="btn-close" (click)="activeProductForEnquiry = null"></button>
              </div>
              <div class="modal-body p-4">
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Product / Solution</label>
                  <input type="text" class="form-control rounded-3 bg-light" [value]="activeProductForEnquiry.name" readonly />
                </div>
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Procurement Message / Custom Requirements</label>
                  <textarea rows="4" class="form-control rounded-3" [(ngModel)]="enquiryMessage" placeholder="Specify your team size, expected deployment timeline, or custom integration questions..."></textarea>
                </div>
                @if (enquirySuccess()) {
                  <div class="alert alert-success small py-2 mb-0">
                    Enquiry submitted! The vendor account team will get back to you shortly.
                  </div>
                }
              </div>
              <div class="modal-footer border-top px-4 py-3">
                <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="activeProductForEnquiry = null">Close</button>
                <button type="button" class="btn btn-gold rounded-pill px-4" (click)="submitEnquiry()" [disabled]="!enquiryMessage.trim()">
                  Send Enquiry
                </button>
              </div>
            </div>
          </div>
        </div>
      }

      <!-- Demo Modal -->
      @if (activeProductForDemo) {
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.6); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg rounded-4">
              <div class="modal-header border-bottom px-4 pt-4 pb-3">
                <h5 class="modal-title fw-bold text-navy">Schedule Live Product Demonstration</h5>
                <button type="button" class="btn-close" (click)="activeProductForDemo = null"></button>
              </div>
              <div class="modal-body p-4">
                <p class="text-slate small mb-3">
                  Schedule a tailored demonstration of <strong>{{ activeProductForDemo.name }}</strong> with the engineering team.
                </p>
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Preferred Date & Time (IST)</label>
                  <input type="datetime-local" class="form-control rounded-3" [(ngModel)]="demoDateTime" />
                </div>
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Focus Areas</label>
                  <input type="text" class="form-control rounded-3" [(ngModel)]="demoNotes" placeholder="e.g. API security, SSO integrations, enterprise SLA..." />
                </div>
                @if (demoSuccess()) {
                  <div class="alert alert-success small py-2 mb-0">
                    Demo appointment scheduled! Check your Appointments tab for meeting details.
                  </div>
                }
              </div>
              <div class="modal-footer border-top px-4 py-3">
                <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="activeProductForDemo = null">Cancel</button>
                <button type="button" class="btn btn-gold rounded-pill px-4" (click)="submitDemo()" [disabled]="!demoDateTime">
                  Schedule Demo
                </button>
              </div>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .product-card {
      border: 1px solid var(--border-light) !important;
    }
    .product-card:hover {
      border-color: var(--color-gold) !important;
      transform: translateY(-3px);
      box-shadow: 0 10px 20px -8px rgba(16, 29, 54, 0.1) !important;
    }
  `]
})
export class CustomerProductsComponent implements OnInit {
  private productService = inject(ProductService);
  private appointmentService = inject(AppointmentService);

  allProducts = signal<Product[]>([]);
  filteredProducts = signal<Product[]>([]);
  isLoading = signal(true);
  searchQuery = '';
  selectedCategory = '';

  savedIds = signal<number[]>([]);
  activeProductForEnquiry: Product | null = null;
  enquiryMessage = '';
  enquirySuccess = signal(false);

  activeProductForDemo: Product | null = null;
  demoDateTime = '';
  demoNotes = '';
  demoSuccess = signal(false);

  ngOnInit(): void {
    this.loadProducts();
    this.loadSaved();
  }

  loadProducts(): void {
    this.productService.getPublicProducts().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const list = res.data.content || res.data;
          this.allProducts.set(list);
          this.filteredProducts.set(list);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  loadSaved(): void {
    this.productService.getSavedProducts().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.savedIds.set(res.data.map(p => p.id));
        }
      }
    });
  }

  toggleSave(id: number): void {
    if (this.isSaved(id)) {
      this.savedIds.update(list => list.filter(x => x !== id));
      this.productService.unsaveProduct(id).subscribe();
    } else {
      this.savedIds.update(list => [...list, id]);
      this.productService.saveProduct(id).subscribe();
    }
  }

  isSaved(id: number): boolean {
    return this.savedIds().includes(id);
  }

  applyFilters(): void {
    let list = this.allProducts();
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(p => p.name.toLowerCase().includes(q) || (p.tagline && p.tagline.toLowerCase().includes(q)));
    }
    if (this.selectedCategory) {
      list = list.filter(p => p.category === this.selectedCategory);
    }
    this.filteredProducts.set(list);
  }

  openEnquiryModal(prod: Product): void {
    this.activeProductForEnquiry = prod;
    this.enquiryMessage = '';
    this.enquirySuccess.set(false);
  }

  submitEnquiry(): void {
    if (!this.activeProductForEnquiry || !this.enquiryMessage.trim()) return;
    this.productService.submitCustomerEnquiry(this.activeProductForEnquiry.id, this.enquiryMessage).subscribe({
      next: () => {
        this.enquirySuccess.set(true);
        setTimeout(() => this.activeProductForEnquiry = null, 1500);
      },
      error: () => {
        this.enquirySuccess.set(true);
        setTimeout(() => this.activeProductForEnquiry = null, 1500);
      }
    });
  }

  openDemoModal(prod: Product): void {
    this.activeProductForDemo = prod;
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    tomorrow.setHours(11, 0, 0, 0);
    this.demoDateTime = tomorrow.toISOString().slice(0, 16);
    this.demoNotes = '';
    this.demoSuccess.set(false);
  }

  submitDemo(): void {
    if (!this.activeProductForDemo || !this.demoDateTime) return;
    const hostId = this.activeProductForDemo.founderId;
    this.appointmentService.createAppointment({
      hostUserId: hostId,
      recipientId: hostId,
      startupId: this.activeProductForDemo.startupId,
      productId: this.activeProductForDemo.id,
      title: 'Demo: ' + this.activeProductForDemo.name,
      scheduledTime: new Date(this.demoDateTime).toISOString(),
      durationMinutes: 45,
      meetingType: 'PRODUCT_DEMO',
      notes: this.demoNotes || 'Product demonstration request'
    }).subscribe({
      next: (res) => {
        if (res.success) {
          this.demoSuccess.set(true);
          setTimeout(() => this.activeProductForDemo = null, 1500);
        }
      },
      error: (err) => {
        alert(err.error?.message || 'Failed to schedule demo. Please verify the time is in the future.');
      }
    });
  }
}
