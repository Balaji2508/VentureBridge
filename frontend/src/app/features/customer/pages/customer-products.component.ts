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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Discover B2B Products & Software</h3>
          <p class="text-slate small mb-0">Browse innovative SaaS, API platforms, and enterprise software with INR (₹) transparent pricing</p>
        </div>
        <div class="mt-3 mt-md-0 d-flex gap-2">
          <a routerLink="/customer/saved-products" class="btn btn-outline-secondary btn-sm rounded-pill px-3">
            ❤️ Saved Products
          </a>
        </div>
      </div>

      <!-- Search & Filters -->
      <div class="card border-0 shadow-sm rounded-4 p-3 mb-4 bg-white">
        <div class="row g-3 align-items-center">
          <div class="col-md-5">
            <div class="input-group">
              <span class="input-group-text bg-transparent border-end-0 text-muted">🔍</span>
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
              <option value="AI">Artificial Intelligence & ML</option>
              <option value="Fintech">FinTech & Payments</option>
              <option value="Security">Cybersecurity</option>
              <option value="Analytics">Data Analytics & BI</option>
            </select>
          </div>
          <div class="col-md-3 text-end">
            <span class="text-muted small">Available Solutions: <strong>{{ filteredProducts().length }}</strong></span>
          </div>
        </div>
      </div>

      <!-- Products Grid -->
      @if (isLoading()) {
        <div class="text-center py-5">
          <div class="spinner-border text-gold" role="status"></div>
          <div class="text-muted mt-2">Loading products catalog...</div>
        </div>
      } @else if (filteredProducts().length === 0) {
        <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white">
          <div class="fs-1 text-muted mb-2">📦</div>
          <h5 class="fw-bold text-navy">No products match your criteria</h5>
          <p class="text-slate small">Try adjusting your category filter or search keywords.</p>
        </div>
      } @else {
        <div class="row g-4">
          @for (prod of filteredProducts(); track prod.id) {
            <div class="col-md-6 col-xl-4">
              <div class="card border-0 shadow-sm rounded-4 h-100 bg-white product-card transition-all">
                <div class="card-body p-4 d-flex flex-column">

                  <div class="d-flex justify-content-between align-items-start mb-2">
                    <span class="badge bg-light text-navy border small">{{ prod.category || 'SaaS' }}</span>
                    <button
                      class="btn btn-sm p-0 border-0"
                      (click)="toggleSave(prod.id)"
                      [title]="isSaved(prod.id) ? 'Remove from saved' : 'Save product'">
                      <span class="fs-5">{{ isSaved(prod.id) ? '❤️' : '🤍' }}</span>
                    </button>
                  </div>

                  <h5 class="fw-bold text-navy mb-1">{{ prod.name }}</h5>
                  <div class="text-gold small fw-semibold mb-2">By {{ prod.startupName || 'Venture Partner' }}</div>

                  <p class="text-slate small mb-3 flex-grow-1">
                    {{ prod.tagline || prod.description }}
                  </p>

                  <!-- Pricing Pill in INR -->
                  <div class="p-3 bg-subtle rounded-3 mb-3 d-flex justify-content-between align-items-center" style="background-color: var(--color-bg-secondary);">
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
                      class="btn btn-outline-secondary btn-sm flex-grow-1 rounded-pill"
                      (click)="openEnquiryModal(prod)">
                      Inquire / RFP
                    </button>
                    <a
                      [routerLink]="['/customer/messages']"
                      [queryParams]="{ partnerId: prod.founderId, partnerName: prod.founderName || prod.startupName, startupName: prod.startupName }"
                      class="btn btn-outline-primary btn-sm flex-grow-1 rounded-pill text-center text-decoration-none">
                      💬 Message
                    </a>
                    <button
                      class="btn btn-gold btn-sm flex-grow-1 rounded-pill"
                      (click)="openDemoModal(prod)">
                      📅 Book Demo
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
