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
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Shortlist</span>
          <h1 class="vb-page-title">Saved Products &amp; Shortlist</h1>
          <p class="vb-page-subtitle">Evaluate shortlisted SaaS tools, compare licensing models, and request demos</p>
        </div>
        <div>
          <a routerLink="/customer/products" class="btn btn-gold btn-sm d-inline-flex align-items-center gap-1">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            Discover More Products
          </a>
        </div>
      </div>

      @if (savedProducts().length === 0) {
        <div class="vb-surface vb-empty-state">
          <div class="vb-empty-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"></path></svg>
          </div>
          <h5 class="fw-semibold text-navy mb-1">No products saved yet</h5>
          <p class="text-slate small mb-3">Browse products in the marketplace and bookmark them to track options for team review.</p>
          <a routerLink="/customer/products" class="btn btn-outline-navy btn-sm mx-auto">
            Browse Products
          </a>
        </div>
      } @else {
        <div class="row g-4">
          @for (prod of savedProducts(); track prod.id) {
            <div class="col-md-6 col-xl-4">
              <div class="vb-surface h-100">
                <div class="card-body p-4 d-flex flex-column h-100">

                  <div class="d-flex justify-content-between align-items-start mb-2">
                    <span class="badge bg-subtle text-navy border small">{{ prod.category }}</span>
                    <button class="btn btn-sm text-danger p-0 border-0 d-inline-flex align-items-center gap-1" (click)="removeSaved(prod.id)">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                      Remove
                    </button>
                  </div>

                  <h5 class="fw-semibold text-navy mb-1">{{ prod.name }}</h5>
                  <small class="text-gold fw-medium mb-2">By {{ prod.startupName }}</small>
                  <p class="text-slate small mb-3 flex-grow-1">{{ prod.tagline || prod.description }}</p>

                  <div class="p-3 vb-subtle-card rounded-3 mb-3 d-flex justify-content-between align-items-center small">
                    <span class="text-muted">Starting</span>
                    <strong class="text-navy fs-6 font-mono">{{ prod.price || 4999 | inrCurrency }} <small class="text-muted fw-normal">/mo</small></strong>
                  </div>

                  <div class="d-flex gap-2 mt-auto">
                    <a routerLink="/customer/demos" class="btn btn-gold btn-sm w-100">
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
