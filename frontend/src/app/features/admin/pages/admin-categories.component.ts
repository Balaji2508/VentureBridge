import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';

interface CategoryItem {
  id: number;
  name: string;
  type: 'INDUSTRY' | 'PRODUCT';
  count: number;
  status: 'ACTIVE' | 'INACTIVE';
}

@Component({
  selector: 'app-admin-categories',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="admin-categories-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Platform Taxonomy</span>
          <h1 class="vb-page-title">Industry &amp; Product Taxonomy</h1>
          <p class="vb-page-subtitle">Manage industry classifications, product tags, and deal verticals</p>
        </div>
        <div>
          <button class="btn btn-gold btn-sm d-inline-flex align-items-center gap-1" (click)="openAddModal()">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            Add New Category
          </button>
        </div>
      </div>

      <div class="vb-surface overflow-hidden">
        <div class="table-responsive">
          <table class="table vb-table align-middle mb-0">
            <thead>
              <tr>
                <th class="ps-4">Category Name</th>
                <th>Classification</th>
                <th>Startups / Products</th>
                <th>Status</th>
                <th class="text-end pe-4">Action</th>
              </tr>
            </thead>
            <tbody>
              @for (cat of categories(); track cat.id) {
                <tr>
                  <td class="ps-4">
                    <span class="fw-semibold text-navy">{{ cat.name }}</span>
                  </td>
                  <td>
                    <span class="badge rounded-pill small px-3 py-1"
                      [ngClass]="cat.type === 'INDUSTRY' ? 'bg-primary-subtle text-primary' : 'bg-warning-subtle text-warning-emphasis'">
                      {{ cat.type }}
                    </span>
                  </td>
                  <td class="text-slate small font-mono">{{ cat.count }} listed</td>
                  <td>
                    <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill small">
                      Active
                    </span>
                  </td>
                  <td class="text-end pe-4">
                    <button class="btn btn-outline-navy btn-sm" (click)="removeCategory(cat.id)">
                      Delete
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>

      @if (showModal) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container" style="max-width: 460px;">
            <div class="vb-modal-header">
              <h5 class="fw-semibold text-navy mb-0">Add Taxonomy Category</h5>
              <button type="button" class="btn-close" (click)="showModal = false"></button>
            </div>
            <div class="vb-modal-body">
              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy">Category Name</label>
                <input type="text" class="form-control" [(ngModel)]="newCatName" placeholder="e.g. SpaceTech, CyberSecurity" />
              </div>
              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy">Classification Type</label>
                <select class="form-select" [(ngModel)]="newCatType">
                  <option value="INDUSTRY">Industry Vertical</option>
                  <option value="PRODUCT">Product Solution Category</option>
                </select>
              </div>
            </div>
            <div class="vb-modal-footer">
              <button type="button" class="btn btn-outline-navy btn-sm" (click)="showModal = false">Cancel</button>
              <button type="button" class="btn btn-gold btn-sm" (click)="addCategory()" [disabled]="!newCatName.trim()">
                Save Category
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminCategoriesComponent {
  categories = signal<CategoryItem[]>([
    { id: 1, name: 'FinTech & Payments', type: 'INDUSTRY', count: 48, status: 'ACTIVE' },
    { id: 2, name: 'Enterprise SaaS', type: 'INDUSTRY', count: 72, status: 'ACTIVE' },
    { id: 3, name: 'Artificial Intelligence & ML', type: 'INDUSTRY', count: 64, status: 'ACTIVE' },
    { id: 4, name: 'AgriTech & Climate', type: 'INDUSTRY', count: 22, status: 'ACTIVE' },
    { id: 5, name: 'CleanTech & EV', type: 'INDUSTRY', count: 18, status: 'ACTIVE' },
    { id: 6, name: 'CRM & Sales Automation', type: 'PRODUCT', count: 35, status: 'ACTIVE' },
    { id: 7, name: 'Cloud Infrastructure & DevOps', type: 'PRODUCT', count: 29, status: 'ACTIVE' }
  ]);

  showModal = false;
  newCatName = '';
  newCatType: 'INDUSTRY' | 'PRODUCT' = 'INDUSTRY';

  openAddModal(): void {
    this.newCatName = '';
    this.showModal = true;
  }

  addCategory(): void {
    if (!this.newCatName.trim()) return;
    this.categories.update(list => [
      ...list,
      {
        id: Date.now(),
        name: this.newCatName.trim(),
        type: this.newCatType,
        count: 0,
        status: 'ACTIVE'
      }
    ]);
    this.showModal = false;
  }

  removeCategory(id: number): void {
    this.categories.update(list => list.filter(c => c.id !== id));
  }
}
