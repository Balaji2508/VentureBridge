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
    <div class="explore-page py-5 bg-subtle min-vh-100" style="background-color: var(--color-bg-subtle);">
      <div class="container-xl">

        <!-- Header -->
        <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-5 pb-3 border-bottom">
          <div>
            <span class="badge-gold-subtle mb-2">Marketplace</span>
            <h1 class="display-6 font-serif fw-bold text-navy mb-1">Innovative Enterprise Products</h1>
            <p class="text-slate small mb-0">Discover cutting-edge SaaS, AI tools and hardware built by Indian startups</p>
          </div>
        </div>

        <!-- Filter Bar -->
        <div class="card border-0 shadow-sm rounded-4 p-3 mb-5 bg-white">
          <div class="row g-3 align-items-center">
            <div class="col-md-6">
              <label class="form-label small fw-semibold text-navy mb-1">Category</label>
              <select class="form-select rounded-3" [(ngModel)]="selectedCategory" (change)="loadProducts()">
                <option value="">All Categories</option>
                <option value="Enterprise SaaS">Enterprise SaaS</option>
                <option value="AI Tools & ML">AI Tools & ML</option>
                <option value="FinTech Infrastructure">FinTech Infrastructure</option>
                <option value="Healthcare Systems">Healthcare Systems</option>
              </select>
            </div>
          </div>
        </div>

        <!-- Products Grid -->
        @if (isLoading()) {
          <div class="text-center py-5">
            <div class="spinner-border text-gold" role="status"></div>
            <p class="text-slate small mt-2">Loading products...</p>
          </div>
        } @else if (products().length === 0) {
          <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white my-4">
            <h4 class="fw-bold text-navy">No Products Found</h4>
            <p class="text-slate small">Check back soon for new product additions from verified startups.</p>
          </div>
        } @else {
          <div class="row g-4">
            @for (product of products(); track product.id) {
              <div class="col-lg-4 col-md-6">
                <div class="card h-100 border-0 rounded-4 shadow-sm p-4 card-hover bg-white d-flex flex-column justify-content-between">
                  <div>
                    <div class="d-flex justify-content-between align-items-center mb-3">
                      <span class="badge bg-light text-navy border px-2 py-1 rounded-pill small">{{ product.category }}</span>
                      <span class="text-muted small">by {{ product.startupName }}</span>
                    </div>

                    <h4 class="fw-bold text-navy mb-2">{{ product.name }}</h4>
                    <p class="text-slate small mb-4" style="line-height: 1.6; min-height: 50px;">{{ product.description }}</p>

                    <div class="bg-light p-3 rounded-3 mb-3 d-flex justify-content-between align-items-center">
                      <span class="text-slate small">Pricing:</span>
                      <strong class="text-navy fs-6">{{ product.price ? (product.price | inrCurrency) + ' / mo' : 'Custom Enterprise' }}</strong>
                    </div>
                  </div>

                  <div class="pt-3 border-top d-flex justify-content-between align-items-center">
                    @if (product.demoUrl) {
                      <a [href]="product.demoUrl" target="_blank" class="btn btn-outline-navy btn-sm rounded-pill px-3">Live Demo ↗</a>
                    } @else {
                      <span></span>
                    }
                    <button class="btn btn-gold btn-sm rounded-pill px-3" (click)="openEnquiryModal(product)">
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
