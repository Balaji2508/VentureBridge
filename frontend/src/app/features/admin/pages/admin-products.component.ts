import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ProductService } from '../../../core/services/product.service';
import { Product } from '../../../core/models/product.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-admin-products',
  standalone: true,
  imports: [CommonModule, InrCurrencyPipe],
  template: `
    <div class="admin-products-page">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Product Catalog Moderation</h3>
          <p class="text-slate small mb-0">Review software products, SaaS listings, and B2B solution pricing</p>
        </div>
      </div>

      <div class="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
        @if (isLoading()) {
          <div class="text-center py-5">
            <div class="spinner-border text-primary" role="status"></div>
            <div class="text-muted mt-2">Loading marketplace products...</div>
          </div>
        } @else if (products().length === 0) {
          <div class="p-5 text-center text-muted">
            <h5>No products listed yet</h5>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table align-middle mb-0">
              <thead class="bg-light">
                <tr class="small text-navy">
                  <th class="ps-4">PRODUCT NAME</th>
                  <th>STARTUP VENDOR</th>
                  <th>CATEGORY</th>
                  <th>PRICING (INR)</th>
                  <th>STATUS</th>
                  <th class="text-end pe-4">FEATURE</th>
                </tr>
              </thead>
              <tbody>
                @for (p of products(); track p.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-bold text-navy">{{ p.name }}</div>
                      <small class="text-slate text-truncate d-block" style="max-width: 250px;">{{ p.tagline || p.description }}</small>
                    </td>
                    <td>
                      <span class="fw-semibold text-navy small">{{ p.startupName || 'Startup Entity' }}</span>
                    </td>
                    <td>
                      <span class="badge bg-light text-navy border small">{{ p.category }}</span>
                    </td>
                    <td class="text-gold small fw-bold">
                      {{ p.price || 4999 | inrCurrency }} <small class="text-muted fw-normal">/mo</small>
                    </td>
                    <td>
                      <span class="badge rounded-pill small px-2 py-1"
                        [ngClass]="p.isActive ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'">
                        {{ p.isActive ? '● Active' : '○ Suspended' }}
                      </span>
                    </td>
                    <td class="text-end pe-4">
                      <button
                        class="btn btn-sm rounded-pill px-3"
                        [ngClass]="p.isFeatured ? 'btn-outline-warning' : 'btn-outline-secondary'"
                        (click)="toggleFeatured(p)">
                        {{ p.isFeatured ? '★ Featured' : '☆ Feature' }}
                      </button>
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
export class AdminProductsComponent implements OnInit {
  private productService = inject(ProductService);
  products = signal<Product[]>([]);
  isLoading = signal(true);

  ngOnInit(): void {
    this.productService.getPublicProducts().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const list = res.data.content || res.data;
          this.products.set(list);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  toggleFeatured(p: Product): void {
    p.isFeatured = !p.isFeatured;
  }
}
