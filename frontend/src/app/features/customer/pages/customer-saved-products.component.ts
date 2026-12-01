import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { ProductService } from '../../../core/services/product.service';
import { Product } from '../../../core/models/product.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-customer-saved-products',
  standalone: true,
  imports: [CommonModule, RouterModule, InrCurrencyPipe],
  template: `
    <div class="customer-saved-products-page">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Saved Products & Shortlist</h3>
          <p class="text-slate small mb-0">Evaluate shortlisted SaaS tools, compare licensing models, and request demos</p>
        </div>
        <div class="mt-3 mt-md-0">
          <a routerLink="/customer/products" class="btn btn-gold btn-sm rounded-pill px-3">
            + Discover More Products
          </a>
        </div>
      </div>

      @if (savedProducts().length === 0) {
        <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white">
          <div class="fs-1 text-muted mb-2">❤️</div>
          <h5 class="fw-bold text-navy">No products saved yet</h5>
          <p class="text-slate small mb-3">Browse products in the marketplace and click the heart icon to save them here for team review.</p>
          <a routerLink="/customer/products" class="btn btn-outline-secondary btn-sm mx-auto rounded-pill px-4">
            Browse Products
          </a>
        </div>
      } @else {
        <div class="row g-4">
          @for (prod of savedProducts(); track prod.id) {
            <div class="col-md-6 col-xl-4">
              <div class="card border-0 shadow-sm rounded-4 h-100 bg-white">
                <div class="card-body p-4 d-flex flex-column">

                  <div class="d-flex justify-content-between align-items-start mb-2">
                    <span class="badge bg-light text-navy border small">{{ prod.category }}</span>
                    <button class="btn btn-sm text-danger p-0 border-0" (click)="removeSaved(prod.id)">
                      ✕ Remove
                    </button>
                  </div>

                  <h5 class="fw-bold text-navy mb-1">{{ prod.name }}</h5>
                  <small class="text-gold fw-semibold mb-2">By {{ prod.startupName }}</small>
                  <p class="text-slate small mb-3 flex-grow-1">{{ prod.tagline || prod.description }}</p>

                  <div class="p-3 bg-light rounded-3 mb-3 d-flex justify-content-between align-items-center small">
                    <span class="text-muted">Starting:</span>
                    <strong class="text-navy fs-6">{{ prod.price || 4999 | inrCurrency }} <small class="text-muted fw-normal">/mo</small></strong>
                  </div>

                  <div class="d-flex gap-2 mt-auto">
                    <a routerLink="/customer/demos" class="btn btn-gold btn-sm w-100 rounded-pill">
                      Book Demo
                    </a>
                  </div>

                </div>
              </div>
            </div>
          }
        </div>
      }
    </div>
  `
})
export class CustomerSavedProductsComponent implements OnInit {
  private productService = inject(ProductService);
  savedProducts = signal<Product[]>([]);

  ngOnInit(): void {
    this.loadSavedProducts();
  }

  loadSavedProducts(): void {
    this.productService.getSavedProducts().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.savedProducts.set(res.data);
        }
      }
    });
  }

  removeSaved(id: number): void {
    this.savedProducts.update(list => list.filter(p => p.id !== id));
    this.productService.unsaveProduct(id).subscribe();
  }
}
