import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ProductService } from '../../../core/services/product.service';
import { AuthService } from '../../../core/services/auth.service';
import { Product } from '../../../core/models/product.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-explore-products',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule, InrCurrencyPipe],
  template: `
    <div class="explore-page py-4 py-lg-5 min-vh-100">
      <div class="container-xl">

        <!-- Header -->
        <div class="vb-page-header">
          <div>
            <div class="vb-eyebrow">Enterprise Marketplace</div>
            <h1 class="vb-page-title">Innovative Enterprise Products</h1>
            <p class="vb-page-subtitle">Discover software, AI tooling, and enterprise infrastructure built by Indian startups</p>
          </div>
        </div>

        <!-- Filter Bar -->
        <div class="vb-surface p-3 mb-4">
          <div class="row g-3 align-items-end">
            <div class="col-md-5">
              <label class="form-label">Category</label>
              <select class="form-select form-select-sm" [(ngModel)]="selectedCategory" (change)="loadProducts()">
                <option value="">All Categories</option>
                <option value="Enterprise SaaS">Enterprise SaaS</option>
                <option value="AI Tools & ML">AI Tools &amp; ML</option>
                <option value="FinTech Infrastructure">FinTech Infrastructure</option>
                <option value="Healthcare Systems">Healthcare Systems</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Products Grid -->
        @if (isLoading()) {
          <div class="row g-4">
            @for (n of [1, 2, 3, 4, 5, 6]; track n) {
              <div class="col-lg-4 col-md-6">
                <div class="vb-surface p-4" style="height: 240px;">
                  <div class="vb-skeleton mb-3" style="width: 45%; height: 18px;"></div>
                  <div class="vb-skeleton mb-2" style="width: 75%; height: 22px;"></div>
                  <div class="vb-skeleton mb-4" style="width: 100%; height: 48px;"></div>
                  <div class="vb-skeleton" style="width: 100%; height: 44px;"></div>
                </div>
              </div>
            }
          </div>
        } @else if (products().length === 0) {
          <div class="vb-empty-state my-4">
            <h5 class="fw-semibold text-navy mb-1">No Products Found</h5>
            <p class="text-slate small mb-0">Try selecting another category or check back as verified startups publish new releases.</p>
          </div>
        } @else {
          <div class="row g-4">
            @for (product of products(); track product.id) {
              <div class="col-lg-4 col-md-6">
                <div class="vb-surface vb-dash-card-hover h-100 p-4 d-flex flex-column justify-content-between">
                  <div>
                    <div class="d-flex justify-content-between align-items-center gap-2 mb-3">
                      <span class="badge bg-light text-navy border px-2 py-1 rounded-pill" style="font-size: 0.72rem;">{{ product.category }}</span>
                      <span class="text-muted small text-truncate">by {{ product.startupName }}</span>
                    </div>

                    <h5 class="fw-bold text-navy mb-2">{{ product.name }}</h5>
                    <p class="text-slate small mb-3 text-truncate-2" style="min-height: 40px;">{{ product.description }}</p>

                    <div class="vb-subtle-card border rounded-3 p-3 mb-3 d-flex justify-content-between align-items-center">
                      <span class="text-muted small">Pricing</span>
                      <strong class="text-navy tabular-nums">{{ product.price ? (product.price | inrCurrency) + ' / mo' : 'Custom Enterprise' }}</strong>
                    </div>
                  </div>

                  <div class="pt-3 border-top d-flex justify-content-between align-items-center gap-2">
                    @if (product.demoUrl) {
                      <a [href]="product.demoUrl" target="_blank" rel="noopener" class="btn btn-outline-navy btn-sm">
                        Live Demo
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M7 17 17 7"/><path d="M7 7h10v10"/></svg>
                      </a>
                    } @else {
                      <span></span>
                    }
                    <button type="button" class="btn btn-gold btn-sm" (click)="openEnquiryModal(product)">
                      Request Demo
                    </button>
                  </div>
                </div>
              </div>
            }
          </div>
        }

      </div>

      <!-- Enquiry / Demo Request Modal -->
      @if (selectedProduct) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <div>
                <h5 class="fw-bold text-navy mb-0">Request Demo / Enquiry</h5>
                <span class="text-slate small">Product: {{ selectedProduct.name }}</span>
              </div>
              <button class="btn-close" (click)="selectedProduct = null"></button>
            </div>

            @if (!authService.isAuthenticated()) {
              <div class="text-center py-4">
                <p class="text-slate">Please sign in to contact the founder for a demo or enterprise enquiry.</p>
                <a routerLink="/login" class="btn btn-gold px-4 py-2">Sign In</a>
              </div>
            } @else {
              @if (enquirySent) {
                <div class="alert alert-success py-2 px-3 small rounded-3 mb-3">
                  ✓ Enquiry sent to the founder! They will contact you shortly.
                </div>
              }
              <form (ngSubmit)="sendEnquiry()">
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Your Message / Requirements</label>
                  <textarea class="form-control" rows="4" placeholder="Describe your team size, use-case, or demo timeline..." [(ngModel)]="enquiryMessage" name="enquiryMessage" required></textarea>
                </div>
                <div class="d-flex justify-content-end gap-2">
                  <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="selectedProduct = null">Cancel</button>
                  <button type="submit" class="btn btn-gold py-2 px-4" [disabled]="!enquiryMessage">Submit Enquiry</button>
                </div>
              </form>
            }
          </div>
        </div>
      }

    </div>
  `
})
export class ExploreProductsComponent implements OnInit {
  private productService = inject(ProductService);
  authService = inject(AuthService);

  products = signal<Product[]>([]);
  isLoading = signal(true);
  selectedCategory = '';

  selectedProduct: Product | null = null;
  enquiryMessage = '';
  enquirySent = false;

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading.set(true);
    this.productService.getPublicProducts(this.selectedCategory).subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          this.products.set(res.data.content || []);
        }
      },
      error: (err) => {
        this.isLoading.set(false);
        console.error('Error fetching products', err);
      }
    });
  }

  openEnquiryModal(product: Product): void {
    this.selectedProduct = product;
    this.enquirySent = false;
    this.enquiryMessage = '';
  }

  sendEnquiry(): void {
    if (!this.selectedProduct || !this.enquiryMessage) return;

    this.productService.submitCustomerEnquiry(this.selectedProduct.id, this.enquiryMessage).subscribe({
      next: () => {
        this.enquirySent = true;
        setTimeout(() => {
          this.selectedProduct = null;
        }, 1500);
      },
      error: (err) => alert(err.error?.message || 'Failed to submit enquiry')
    });
  }
}
