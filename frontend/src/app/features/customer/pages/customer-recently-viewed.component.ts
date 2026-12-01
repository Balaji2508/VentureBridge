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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Recently Viewed Products & Solutions</h3>
          <p class="text-slate small mb-0">Revisit software and startup offerings you recently browsed</p>
        </div>
        <div class="mt-3 mt-md-0">
          <a routerLink="/customer/products" class="btn btn-gold btn-sm rounded-pill px-3">
            Browse All Products
          </a>
        </div>
      </div>

      <div class="row g-4">
        @for (prod of recentProducts(); track prod.id) {
          <div class="col-md-6 col-xl-4">
            <div class="card border-0 shadow-sm rounded-4 h-100 bg-white">
              <div class="card-body p-4 d-flex flex-column">
                <span class="badge bg-light text-navy border small mb-2 align-self-start">{{ prod.category }}</span>
                <h5 class="fw-bold text-navy mb-1">{{ prod.name }}</h5>
                <small class="text-gold fw-semibold mb-2">By {{ prod.startupName }}</small>
                <p class="text-slate small mb-3 flex-grow-1">{{ prod.tagline || prod.description }}</p>

                <div class="p-3 bg-light rounded-3 mb-3 d-flex justify-content-between align-items-center small">
                  <span class="text-muted">Starting:</span>
                  <strong class="text-navy">{{ prod.price || 4999 | inrCurrency }} /mo</strong>
                </div>

                <div class="d-flex gap-2 mt-auto">
                  <a routerLink="/customer/demos" class="btn btn-gold btn-sm w-100 rounded-pill">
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
