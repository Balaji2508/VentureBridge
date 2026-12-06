import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ProductService } from '../../../core/services/product.service';
import { StartupService } from '../../../core/services/startup.service';
import { Product } from '../../../core/models/product.models';
import { Startup } from '../../../core/models/startup.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';
import { IndiaFormValidators } from '../../../core/validators/india-form.validators';
import { applyServerValidationErrors, getControlErrorMessage, showFieldError } from '../../../core/validators/form-error.util';

@Component({
  selector: 'app-founder-products',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, InrCurrencyPipe],
  template: `
    <div class="founder-products-page">
      <!-- Page Header -->
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Product Catalog</div>
          <h1 class="vb-page-title">Products &amp; Solutions</h1>
          <p class="vb-page-subtitle">Showcase B2B SaaS, AI APIs, and enterprise solutions to corporate buyers and investors</p>
        </div>
        <div>
          <button type="button" class="btn btn-gold btn-sm" (click)="openAddProductModal()">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            <span>Add Product</span>
          </button>
        </div>
      </div>

      <!-- Published Products Grid -->
      <div class="vb-surface p-4 mb-4">
        <div class="d-flex justify-content-between align-items-center mb-4">
          <div class="d-flex align-items-center gap-2">
            <h5 class="fw-semibold text-navy mb-0">Catalog Products</h5>
            <span class="badge bg-light text-navy border rounded-pill tabular-nums" style="font-size: 0.72rem;">{{ products().length }}</span>
          </div>
        </div>

        @if (isLoading()) {
          <div class="text-center py-5">
            <div class="spinner-border spinner-border-sm text-gold" role="status"></div>
            <div class="text-muted mt-2 small">Loading your catalog...</div>
          </div>
        } @else if (products().length === 0) {
          <div class="vb-empty-state">
            <div class="vb-kpi-icon vb-kpi-icon-gold mx-auto mb-3">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z"/></svg>
            </div>
            <h5 class="fw-semibold text-navy mb-1">No products listed yet</h5>
            <p class="text-slate small mb-3">Add your B2B SaaS, enterprise platform, or API offering to receive enterprise demo enquiries.</p>
            <button type="button" class="btn btn-gold btn-sm" (click)="openAddProductModal()">
              Add First Product
            </button>
          </div>
        } @else {
          <div class="row g-4">
            @for (p of products(); track p.id) {
              <div class="col-md-6 col-xl-4">
                <div class="vb-surface vb-dash-card-hover h-100 overflow-hidden d-flex flex-column justify-content-between">
                  <div>
                    <div class="product-banner position-relative bg-light border-bottom d-flex align-items-center justify-content-center overflow-hidden" style="height: 132px;">
                      @if (p.imageUrl || p.thumbnailUrl) {
                        <img [src]="p.imageUrl || p.thumbnailUrl" [alt]="p.name" class="w-100 h-100 object-fit-cover" />
                      } @else {
                        <div class="text-center p-3 text-muted d-flex flex-column align-items-center gap-1">
                          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>
                          <span class="small fw-medium text-slate">{{ p.name }}</span>
                        </div>
                      }

                      <span class="position-absolute top-0 end-0 m-2 status-badge" [ngClass]="p.isActive !== false ? 'status-active' : 'status-inactive'">
                        {{ p.isActive !== false ? 'Active' : 'Inactive' }}
                      </span>
                    </div>

                    <div class="p-3">
                      <div class="d-flex justify-content-between align-items-center mb-1">
                        <span class="badge bg-light text-navy border" style="font-size: 0.7rem;">{{ p.category || p.categoryName || 'Enterprise SaaS' }}</span>
                        <span class="text-muted small text-truncate" style="max-width: 140px;" title="{{ p.startupName }}">{{ p.startupName }}</span>
                      </div>

                      <h5 class="fw-bold text-navy mb-1 mt-2 text-truncate" title="{{ p.name }}">{{ p.name }}</h5>
                      @if (p.tagline) {
                        <p class="text-slate small fw-medium mb-2 text-truncate">{{ p.tagline }}</p>
                      }
                      <p class="text-slate small mb-3 text-truncate-2">{{ p.description }}</p>

                      <div class="d-flex justify-content-between align-items-center vb-subtle-card border p-2 rounded-3 small mb-2">
                        <span class="text-muted">{{ p.pricingModel || 'Subscription' }}</span>
                        <span class="fw-bold text-navy tabular-nums">
                          {{ (p.price || p.startingPrice || 0) | inrCurrency }}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div class="p-3 pt-0 border-top mt-auto">
                    <div class="d-flex gap-2 pt-3">
                      <button
                        type="button"
                        class="btn btn-outline-navy btn-sm flex-grow-1"
                        (click)="openDetailsModal(p)">
                        Details
                      </button>
                      <button
                        type="button"
                        class="btn btn-pill-subtle btn-sm flex-grow-1"
                        (click)="openEditProductModal(p)">
                        Edit
                      </button>
                      <button
                        type="button"
                        class="btn btn-outline-danger btn-sm px-2"
                        title="Delete Product"
                        aria-label="Delete Product"
                        (click)="confirmDeleteProduct(p)">
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/></svg>
                      </button>
                    </div>
                  </div>

                </div>
              </div>
            }
          </div>
        }
      </div>

      <!-- Add / Edit Product Modal -->
      @if (showAddModal || showEditModal) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-navy mb-0">{{ showEditModal ? 'Edit Product Offering' : 'Add New Product Offering' }}</h5>
              <button class="btn-close" (click)="closeFormModal()"></button>
            </div>

            <form [formGroup]="productForm" (ngSubmit)="onSaveProduct()" novalidate>
              <div class="row g-3">
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Parent Startup <span class="text-danger">*</span></label>
                  <select class="form-select" formControlName="startupId" [class.is-invalid]="hasError('startupId')">
                    @for (st of startups(); track st.id) {
                      <option [value]="st.id">{{ st.name }}</option>
                    }
                  </select>
                  @if (hasError('startupId')) {
                    <div class="invalid-feedback d-block small">{{ getError('startupId', { required: 'Please select a parent startup.' }) }}</div>
                  }
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Product Name <span class="text-danger">*</span></label>
                  <input type="text" class="form-control" formControlName="name" placeholder="e.g. ContractIntel AI" [class.is-invalid]="hasError('name')" />
                  @if (hasError('name')) {
                    <div class="invalid-feedback d-block small">{{ getError('name', { required: 'Please enter the product name.' }) }}</div>
                  }
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Category <span class="text-danger">*</span></label>
                  <select class="form-select" formControlName="category" [class.is-invalid]="hasError('category')">
                    <option value="Enterprise SaaS">Enterprise SaaS</option>
                    <option value="AI Tools & ML">AI Tools & ML</option>
                    <option value="FinTech Infrastructure">FinTech Infrastructure</option>
                    <option value="Healthcare Systems">Healthcare Systems</option>
                    <option value="CleanTech & EV">CleanTech & EV</option>
                    <option value="Supply Chain & Logistics">Supply Chain & Logistics</option>
                  </select>
                  @if (hasError('category')) {
                    <div class="invalid-feedback d-block small">{{ getError('category', { required: 'Please select a category.' }) }}</div>
                  }
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Pricing Model / Type</label>
                  <select class="form-select" formControlName="pricingModel">
                    <option value="Monthly Subscription">Monthly Subscription</option>
                    <option value="Annual Enterprise License">Annual Enterprise License</option>
                    <option value="Usage-based / API Calls">Usage-based / API Calls</option>
                    <option value="Freemium with Pro Tiers">Freemium with Pro Tiers</option>
                    <option value="Custom Enterprise Contract">Custom Enterprise Contract</option>
                  </select>
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Price (INR ₹) <span class="text-danger">*</span></label>
                  <input type="number" class="form-control" formControlName="price" placeholder="49000" min="0" [class.is-invalid]="hasError('price')" />
                  @if (hasError('price')) {
                    <div class="invalid-feedback d-block small">{{ getError('price', { required: 'Please enter product price.', min: 'Price must be 0 or greater.' }) }}</div>
                  }
                </div>
                <div class="col-md-6">
                  <label class="form-label small fw-semibold text-navy">Catalog Status</label>
                  <select class="form-select" formControlName="isActive">
                    <option [value]="true">Active (Visible in Marketplace)</option>
                    <option [value]="false">Inactive (Draft / Hidden)</option>
                  </select>
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Product Tagline</label>
                  <input type="text" class="form-control" formControlName="tagline" placeholder="Enterprise Contract Intelligence & Review Engine" />
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Image / Thumbnail URL</label>
                  <input type="url" class="form-control" formControlName="imageUrl" placeholder="https://images.unsplash.com/photo-..." [class.is-invalid]="hasError('imageUrl')" />
                  @if (hasError('imageUrl')) {
                    <div class="invalid-feedback d-block small">{{ getError('imageUrl') }}</div>
                  }
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Full Description <span class="text-danger">*</span></label>
                  <textarea class="form-control" rows="3" formControlName="description" placeholder="Automates complex contract and diligence reviews using specialized NLP models..." [class.is-invalid]="hasError('description')"></textarea>
                  @if (hasError('description')) {
                    <div class="invalid-feedback d-block small">{{ getError('description', { required: 'Please enter a product description.' }) }}</div>
                  }
                </div>
                <div class="col-12">
                  <label class="form-label small fw-semibold text-navy">Demo / Website Link</label>
                  <input type="url" class="form-control" formControlName="demoUrl" placeholder="https://demo.venturebridge.com" [class.is-invalid]="hasError('demoUrl')" />
                  @if (hasError('demoUrl')) {
                    <div class="invalid-feedback d-block small">{{ getError('demoUrl') }}</div>
                  }
                </div>
              </div>

              @if (formError()) {
                <div class="alert alert-danger small py-2 mt-3 mb-0">
                  {{ formError() }}
                </div>
              }

              <div class="d-flex justify-content-end gap-2 mt-4 pt-3 border-top">
                <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="closeFormModal()">Cancel</button>
                <button type="submit" class="btn btn-gold py-2 px-4" [disabled]="isSubmitting()">
                  {{ isSubmitting() ? 'Saving...' : (showEditModal ? 'Update Product' : 'Create Product') }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }

      <!-- Delete Confirmation Modal -->
      @if (productToDelete) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 480px;">
            <div class="d-flex justify-content-between align-items-center pb-2 border-bottom mb-3">
              <h5 class="fw-bold text-danger mb-0">Delete Product Offering</h5>
              <button class="btn-close" (click)="productToDelete = null"></button>
            </div>

            <p class="text-slate small mb-3">
              Are you sure you want to permanently delete <strong>"{{ productToDelete.name }}"</strong>? This action cannot be undone.
            </p>

            <div class="d-flex justify-content-end gap-2 pt-2 border-top">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="productToDelete = null">Cancel</button>
              <button type="button" class="btn btn-danger rounded-pill py-2 px-4" (click)="executeDeleteProduct()" [disabled]="isDeleting()">
                {{ isDeleting() ? 'Deleting...' : 'Confirm Delete' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- View Details Modal -->
      @if (viewingProduct) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="fw-bold text-navy mb-0">Product Details</h5>
              <button class="btn-close" (click)="viewingProduct = null"></button>
            </div>

            <div class="mb-3">
              @if (viewingProduct.imageUrl || viewingProduct.thumbnailUrl) {
                <img [src]="viewingProduct.imageUrl || viewingProduct.thumbnailUrl" class="w-100 rounded-3 mb-3 object-fit-cover" style="max-height: 220px;" />
              }
              <div class="d-flex justify-content-between align-items-start mb-2">
                <div>
                  <span class="badge bg-light text-navy border small me-2">{{ viewingProduct.category || viewingProduct.categoryName || 'Enterprise SaaS' }}</span>
                  <span class="status-badge" [ngClass]="viewingProduct.isActive !== false ? 'status-active' : 'status-inactive'">
                    {{ viewingProduct.isActive !== false ? 'Active' : 'Inactive' }}
                  </span>
                </div>
                <div class="text-end">
                  <div class="fw-bold text-navy fs-5">{{ (viewingProduct.price || viewingProduct.startingPrice || 0) | inrCurrency }}</div>
                  <small class="text-muted">{{ viewingProduct.pricingModel || 'Subscription' }}</small>
                </div>
              </div>

              <h4 class="fw-bold text-navy mb-1">{{ viewingProduct.name }}</h4>
              @if (viewingProduct.tagline) {
                <p class="text-gold fw-semibold small mb-2">{{ viewingProduct.tagline }}</p>
              }
              <p class="text-slate small mb-3">{{ viewingProduct.description }}</p>

              @if (viewingProduct.demoUrl || viewingProduct.demoVideoUrl) {
                <div class="p-3 bg-light rounded-3 d-flex justify-content-between align-items-center">
                  <div>
                    <span class="d-block small text-muted">Interactive Demo</span>
                    <a [href]="viewingProduct.demoUrl || viewingProduct.demoVideoUrl" target="_blank" class="fw-semibold text-gold small text-decoration-none">
                      {{ viewingProduct.demoUrl || viewingProduct.demoVideoUrl }} ↗
                    </a>
                  </div>
                  <a [href]="viewingProduct.demoUrl || viewingProduct.demoVideoUrl" target="_blank" class="btn btn-gold btn-sm px-3 py-1">
                    Open Demo
                  </a>
                </div>
              }
            </div>

            <div class="d-flex justify-content-end gap-2 pt-3 border-top">
              <button type="button" class="btn btn-pill-subtle py-2 px-3" (click)="viewingProduct = null">Close</button>
              <button type="button" class="btn btn-outline-secondary py-2 px-3 rounded-pill" (click)="openEditProductModal(viewingProduct)">Edit</button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .product-card {
      transition: transform 0.2s ease, box-shadow 0.2s ease;
      border: 1px solid var(--border-light) !important;
    }
    .product-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow-md) !important;
    }
    .text-truncate-2 {
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }
  `]
})
export class FounderProductsComponent implements OnInit {
  private productService = inject(ProductService);
  private startupService = inject(StartupService);
  private fb = inject(FormBuilder);

  products = signal<Product[]>([]);
  startups = signal<Startup[]>([]);
  isLoading = signal(true);
  isSubmitting = signal(false);
  isDeleting = signal(false);
  formError = signal<string | null>(null);

  showAddModal = false;
  showEditModal = false;
  formSubmitted = false;
  editingProductId: number | null = null;
  productToDelete: Product | null = null;
  viewingProduct: Product | null = null;

  productForm: FormGroup = this.fb.group({
    startupId: [null, Validators.required],
    name: ['', [IndiaFormValidators.trimmedRequired]],
    tagline: [''],
    description: ['', [IndiaFormValidators.trimmedRequired]],
    category: ['Enterprise SaaS', Validators.required],
    pricingModel: ['Monthly Subscription'],
    price: [24999, [Validators.required, Validators.min(0)]],
    imageUrl: ['', [IndiaFormValidators.optionalUrl]],
    demoUrl: ['', [IndiaFormValidators.optionalUrl]],
    isActive: [true]
  });

  hasError(name: string): boolean {
    return showFieldError(this.productForm.get(name), this.formSubmitted);
  }

  getError(name: string, labels: { required?: string; min?: string } = {}): string {
    return getControlErrorMessage(this.productForm.get(name), labels);
  }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.isLoading.set(true);
    this.startupService.getMyStartups().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.startups.set(res.data);
          if (res.data.length > 0 && !this.productForm.get('startupId')?.value) {
            this.productForm.patchValue({ startupId: res.data[0].id });
          }
        }
      }
    });

    this.productService.getFounderProducts().subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          this.products.set(res.data);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  openAddProductModal(): void {
    this.showEditModal = false;
    this.formSubmitted = false;
    this.editingProductId = null;
    this.formError.set(null);
    const defaultStartupId = this.startups().length > 0 ? this.startups()[0].id : null;
    this.productForm.reset({
      startupId: defaultStartupId,
      name: '',
      tagline: '',
      description: '',
      category: 'Enterprise SaaS',
      pricingModel: 'Monthly Subscription',
      price: 49000,
      imageUrl: '',
      demoUrl: '',
      isActive: true
    });
    this.showAddModal = true;
  }

  openEditProductModal(p: Product): void {
    this.viewingProduct = null;
    this.showAddModal = false;
    this.formSubmitted = false;
    this.editingProductId = p.id;
    this.formError.set(null);
    this.productForm.patchValue({
      startupId: p.startupId || (this.startups().length > 0 ? this.startups()[0].id : null),
      name: p.name,
      tagline: p.tagline || '',
      description: p.description || '',
      category: p.category || p.categoryName || 'Enterprise SaaS',
      pricingModel: p.pricingModel || 'Monthly Subscription',
      price: p.price || p.startingPrice || 49000,
      imageUrl: p.imageUrl || p.thumbnailUrl || '',
      demoUrl: p.demoUrl || p.demoVideoUrl || '',
      isActive: p.isActive !== false
    });
    this.showEditModal = true;
  }

  openDetailsModal(p: Product): void {
    this.viewingProduct = p;
  }

  closeFormModal(): void {
    this.showAddModal = false;
    this.showEditModal = false;
    this.editingProductId = null;
    this.formError.set(null);
  }

  onSaveProduct(): void {
    this.formSubmitted = true;
    this.formError.set(null);
    if (this.productForm.invalid) {
      this.productForm.markAllAsTouched();
      this.formError.set('Please fix the highlighted product fields before saving.');
      return;
    }
    this.isSubmitting.set(true);

    const formVal = this.productForm.value;
    const payload = {
      ...formVal,
      startingPrice: formVal.price,
      thumbnailUrl: formVal.imageUrl,
      demoVideoUrl: formVal.demoUrl
    };

    if (this.showEditModal && this.editingProductId) {
      this.productService.updateProduct(this.editingProductId, payload).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.closeFormModal();
          this.loadData();
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.formError.set(applyServerValidationErrors(this.productForm, err, { startingPrice: 'price', demoVideoUrl: 'demoUrl', thumbnailUrl: 'imageUrl' }));
        }
      });
    } else {
      this.productService.createProduct(payload).subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.closeFormModal();
          this.loadData();
        },
        error: (err) => {
          this.isSubmitting.set(false);
          this.formError.set(applyServerValidationErrors(this.productForm, err, { startingPrice: 'price', demoVideoUrl: 'demoUrl', thumbnailUrl: 'imageUrl' }));
        }
      });
    }
  }

  confirmDeleteProduct(p: Product): void {
    this.productToDelete = p;
  }

  executeDeleteProduct(): void {
    if (!this.productToDelete) return;
    this.isDeleting.set(true);
    this.productService.deleteProduct(this.productToDelete.id).subscribe({
      next: () => {
        this.isDeleting.set(false);
        this.productToDelete = null;
        this.loadData();
      },
      error: (err) => {
        this.isDeleting.set(false);
        alert(err.error?.message || 'Failed to delete product');
      }
    });
  }
}
