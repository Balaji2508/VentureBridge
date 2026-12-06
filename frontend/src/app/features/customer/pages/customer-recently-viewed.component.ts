import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { Product } from '../../../core/models/product.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-customer-recently-viewed',
  standalone: true,
  imports: [CommonModule, RouterModule, InrCurrencyPipe],
  template: `
    <div class="customer-recently-viewed-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Browsing History</span>
          <h1 class="vb-page-title">Recently Viewed Products &amp; Solutions</h1>
          <p class="vb-page-subtitle">Revisit software and startup offerings you recently browsed</p>
        </div>
        <div>
          <a routerLink="/customer/products" class="btn btn-gold btn-sm">
            Browse All Products
          </a>
        </div>
      </div>

      <div class="row g-4">
        @for (prod of recentProducts(); track prod.id) {
          <div class="col-md-6 col-xl-4">
            <div class="vb-surface h-100">
              <div class="card-body p-4 d-flex flex-column h-100">
                <span class="badge bg-subtle text-navy border small mb-2 align-self-start">{{ prod.category }}</span>
                <h5 class="fw-semibold text-navy mb-1">{{ prod.name }}</h5>
                <small class="text-gold fw-medium mb-2">By {{ prod.startupName }}</small>
                <p class="text-slate small mb-3 flex-grow-1">{{ prod.tagline || prod.description }}</p>

                <div class="p-3 vb-subtle-card rounded-3 mb-3 d-flex justify-content-between align-items-center small">
                  <span class="text-muted">Starting</span>
                  <strong class="text-navy font-mono">{{ prod.price || 4999 | inrCurrency }} /mo</strong>
                </div>

                <div class="d-flex gap-2 mt-auto">
                  <a routerLink="/customer/demos" class="btn btn-gold btn-sm w-100">
                    Schedule Demo
                  </a>
                </div>
              </div>
            </div>
          </div>
        }
      </div>
    </div>
  `
})
export class CustomerRecentlyViewedComponent implements OnInit {
  private productService = inject(ProductService);
  recentProducts = signal<Product[]>([]);

  ngOnInit(): void {
    this.productService.getPublicProducts().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          const list: Product[] = res.data.content || res.data;
          this.recentProducts.set(list.slice(0, 3));
        }
      }
    });
  }
}
