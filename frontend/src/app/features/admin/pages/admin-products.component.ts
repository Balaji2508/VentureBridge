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
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Catalog Governance</span>
          <h1 class="vb-page-title">Product Catalog Moderation</h1>
          <p class="vb-page-subtitle">Review software products, SaaS listings, and B2B solution pricing</p>
        </div>
      </div>

      <div class="vb-surface overflow-hidden">
        @if (isLoading()) {
          <div class="p-4">
            @for (i of [1,2,3]; track i) {
              <div class="vb-skeleton mb-2" style="height: 50px;"></div>
            }
          </div>
        } @else if (products().length === 0) {
          <div class="vb-empty-state">
            <h5 class="fw-semibold text-navy mb-0">No products listed yet</h5>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table vb-table align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-4">Product Name</th>
                  <th>Startup Vendor</th>
                  <th>Category</th>
                  <th>Pricing (INR)</th>
                  <th>Status</th>
                  <th class="text-end pe-4">Feature</th>
                </tr>
              </thead>
              <tbody>
                @for (p of products(); track p.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-semibold text-navy">{{ p.name }}</div>
                      <small class="text-slate text-truncate d-block" style="max-width: 250px;">{{ p.tagline || p.description }}</small>
                    </td>
                    <td>
                      <span class="fw-semibold text-navy small">{{ p.startupName || 'Startup Entity' }}</span>
                    </td>
                    <td>
                      <span class="badge bg-subtle text-navy border small">{{ p.category }}</span>
                    </td>
                    <td class="text-gold small fw-semibold font-mono">
                      {{ p.price || 4999 | inrCurrency }} <small class="text-muted fw-normal">/mo</small>
                    </td>
                    <td>
                      <span class="badge rounded-pill small px-2 py-1"
                        [ngClass]="p.isActive ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'">
                        {{ p.isActive ? 'Active' : 'Suspended' }}
                      </span>
                    </td>
                    <td class="text-end pe-4">
                      <button
                        class="btn btn-sm px-3"
                        [ngClass]="p.isFeatured ? 'btn-outline-warning' : 'btn-outline-navy'"
                        (click)="toggleFeatured(p)">
                        {{ p.isFeatured ? 'Featured' : 'Feature' }}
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
