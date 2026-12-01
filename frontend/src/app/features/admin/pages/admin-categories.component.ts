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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Industry & Product Taxonomy Management</h3>
          <p class="text-slate small mb-0">Manage industry classifications, product tags, and deal verticals</p>
        </div>
        <div class="mt-3 mt-md-0">
          <button class="btn btn-gold btn-sm rounded-pill px-3" (click)="openAddModal()">
            + Add New Category
          </button>
        </div>
      </div>

      <div class="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
        <div class="table-responsive">
          <table class="table align-middle mb-0">
            <thead class="bg-light">
              <tr class="small text-navy">
                <th class="ps-4">CATEGORY NAME</th>
                <th>CLASSIFICATION</th>
                <th>STARTUPS / PRODUCTS</th>
                <th>STATUS</th>
                <th class="text-end pe-4">ACTION</th>
              </tr>
            </thead>
            <tbody>
              @for (cat of categories(); track cat.id) {
                <tr>
                  <td class="ps-4">
                    <span class="fw-bold text-navy">{{ cat.name }}</span>
                  </td>
                  <td>
                    <span class="badge rounded-pill small px-3 py-1"
                      [ngClass]="cat.type === 'INDUSTRY' ? 'bg-primary-subtle text-primary' : 'bg-warning-subtle text-warning-emphasis'">
                      {{ cat.type }}
                    </span>
                  </td>
                  <td class="text-slate small">{{ cat.count }} listed</td>
                  <td>
                    <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill small">
                      ● Active
                    </span>
                  </td>
                  <td class="text-end pe-4">
                    <button class="btn btn-outline-secondary btn-sm rounded-pill px-3" (click)="removeCategory(cat.id)">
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
        <div class="modal fade show d-block" tabindex="-1" style="background-color: rgba(16, 29, 54, 0.6); backdrop-filter: blur(2px);">
          <div class="modal-dialog modal-dialog-centered">
            <div class="modal-content border-0 shadow-lg rounded-4">
              <div class="modal-header border-bottom px-4 pt-4 pb-3">
                <h5 class="modal-title fw-bold text-navy">Add Taxonomy Category</h5>
                <button type="button" class="btn-close" (click)="showModal = false"></button>
              </div>
              <div class="modal-body p-4">
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Category Name</label>
                  <input type="text" class="form-control rounded-3" [(ngModel)]="newCatName" placeholder="e.g. SpaceTech, CyberSecurity" />
                </div>
                <div class="mb-3">
                  <label class="form-label small fw-semibold text-navy">Classification Type</label>
                  <select class="form-select rounded-3" [(ngModel)]="newCatType">
                    <option value="INDUSTRY">Industry Vertical</option>
                    <option value="PRODUCT">Product Solution Category</option>
                  </select>
                </div>
              </div>
              <div class="modal-footer border-top px-4 py-3">
                <button type="button" class="btn btn-outline-secondary rounded-pill px-4" (click)="showModal = false">Cancel</button>
                <button type="button" class="btn btn-gold rounded-pill px-4" (click)="addCategory()" [disabled]="!newCatName.trim()">
                  Save Category
                </button>
              </div>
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
