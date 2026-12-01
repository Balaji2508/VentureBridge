import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { StartupService } from '../../../core/services/startup.service';
import { Startup } from '../../../core/models/startup.models';

@Component({
  selector: 'app-customer-startups',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="customer-startups-page">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Discover Innovative Startups & Vendors</h3>
          <p class="text-slate small mb-0">Procure cutting-edge B2B solutions, software, and services built by Indian founders</p>
        </div>
        <div class="mt-3 mt-md-0">
          <a routerLink="/customer/products" class="btn btn-gold btn-sm rounded-pill px-3">
            Browse Product Catalog
          </a>
        </div>
      </div>

      <!-- Filters -->
      <div class="card border-0 shadow-sm rounded-4 p-3 mb-4 bg-white">
        <div class="row g-3 align-items-center">
          <div class="col-md-6">
            <div class="input-group">
              <span class="input-group-text bg-transparent border-end-0 text-muted">🔍</span>
              <input
                type="text"
                class="form-control border-start-0 ps-0"
                placeholder="Search startups by name, industry, product offerings..."
                [(ngModel)]="searchQuery"
                (ngModelChange)="applyFilters()" />
            </div>
          </div>
          <div class="col-md-4">
            <select class="form-select" [(ngModel)]="selectedIndustry" (ngModelChange)="applyFilters()">
              <option value="">All Industries & Sectors</option>
              <option value="Enterprise SaaS">Enterprise SaaS</option>
              <option value="FinTech">FinTech & Payments</option>
              <option value="AI / ML">AI & Automation</option>
              <option value="HealthTech">HealthTech</option>
              <option value="Logistics">Supply Chain & Logistics</option>
            </select>
          </div>
          <div class="col-md-2 text-end">
            <span class="text-muted small"><strong>{{ filteredList().length }}</strong> vendors</span>
          </div>
        </div>
      </div>

      <!-- Grid -->
      @if (isLoading()) {
        <div class="text-center py-5">
          <div class="spinner-border text-warning" role="status"></div>
          <div class="text-muted mt-2">Loading verified startup vendors...</div>
        </div>
      } @else if (filteredList().length === 0) {
        <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white">
          <div class="fs-1 text-muted mb-2">🏢</div>
          <h5 class="fw-bold text-navy">No startup vendors found</h5>
          <p class="text-slate small">Try relaxing your search terms or view our all-products catalog.</p>
        </div>
      } @else {
        <div class="row g-4">
          @for (s of filteredList(); track s.id) {
            <div class="col-md-6 col-xl-4">
              <div class="card border-0 shadow-sm rounded-4 h-100 bg-white border">
                <div class="card-body p-4 d-flex flex-column">

                  <div class="d-flex justify-content-between align-items-start mb-2">
                    <span class="badge bg-light text-navy border small">{{ s.industry || 'Technology' }}</span>
                    @if (s.verificationStatus === 'VERIFIED') {
                      <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill small">
                        ✓ MCA Verified
                      </span>
                    }
                  </div>

                  <h5 class="fw-bold text-navy mb-1">{{ s.name }}</h5>
                  <p class="text-slate small mb-3 flex-grow-1">{{ s.shortDescription }}</p>

                  <div class="d-flex justify-content-between small text-slate py-2 border-top border-bottom mb-3">
                    <span>📍 {{ s.city || 'India' }}, {{ s.state || 'IN' }}</span>
                    <span>Team: {{ s.teamSize || '10-50' }}</span>
                  </div>

                  <div class="d-flex flex-wrap gap-2 mt-auto">
                    <a routerLink="/customer/products" class="btn btn-outline-secondary btn-sm flex-grow-1 rounded-pill">
                      Products
                    </a>
                    <a
                      [routerLink]="['/customer/messages']"
                      [queryParams]="{ partnerId: s.founderId, partnerName: s.founderName, startupName: s.name, startupLogo: s.logoUrl }"
                      class="btn btn-outline-primary btn-sm flex-grow-1 rounded-pill text-center">
                      💬 Message
                    </a>
                    <a
                      [routerLink]="['/customer/demos']"
                      class="btn btn-gold btn-sm flex-grow-1 rounded-pill text-center">
                      📅 Book Demo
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
export class CustomerStartupsComponent implements OnInit {
  private startupService = inject(StartupService);

  allStartups = signal<Startup[]>([]);
  filteredList = signal<Startup[]>([]);
  isLoading = signal(true);
  searchQuery = '';
  selectedIndustry = '';

  ngOnInit(): void {
    this.startupService.getPublicStartups().subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          const list = res.data.content || res.data;
          this.allStartups.set(list);
          this.filteredList.set(list);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  applyFilters(): void {
    let list = this.allStartups();
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      list = list.filter(s => s.name.toLowerCase().includes(q) || (s.shortDescription && s.shortDescription.toLowerCase().includes(q)));
    }
    if (this.selectedIndustry) {
      list = list.filter(s => s.industry === this.selectedIndustry);
    }
    this.filteredList.set(list);
  }
}
