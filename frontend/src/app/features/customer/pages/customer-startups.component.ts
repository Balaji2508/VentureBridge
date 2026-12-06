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
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Verified Vendors</span>
          <h1 class="vb-page-title">Discover Innovative Startups &amp; Vendors</h1>
          <p class="vb-page-subtitle">Procure vetted B2B solutions, software, and services built by Indian founders</p>
        </div>
        <div>
          <a routerLink="/customer/products" class="btn btn-gold btn-sm">
            Browse Product Catalog
          </a>
        </div>
      </div>

      <!-- Filters -->
      <div class="vb-surface p-3 mb-4">
        <div class="row g-3 align-items-center">
          <div class="col-md-6">
            <div class="input-group">
              <span class="input-group-text bg-transparent border-end-0 text-muted">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              </span>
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
              <option value="">All Industries &amp; Sectors</option>
              <option value="Enterprise SaaS">Enterprise SaaS</option>
              <option value="FinTech">FinTech &amp; Payments</option>
              <option value="AI / ML">AI &amp; Automation</option>
              <option value="HealthTech">HealthTech</option>
              <option value="Logistics">Supply Chain &amp; Logistics</option>
            </select>
          </div>
          <div class="col-md-2 text-md-end">
            <span class="text-muted small"><strong class="text-navy font-mono">{{ filteredList().length }}</strong> vendors</span>
          </div>
        </div>
      </div>

      <!-- Grid -->
      @if (isLoading()) {
        <div class="row g-4">
          @for (i of [1,2,3]; track i) {
            <div class="col-md-6 col-xl-4"><div class="vb-skeleton" style="height: 220px;"></div></div>
          }
        </div>
      } @else if (filteredList().length === 0) {
        <div class="vb-surface vb-empty-state">
          <div class="vb-empty-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M3 21h18"></path><path d="M5 21V7l8-4v18"></path><path d="M19 21V11l-6-4"></path><path d="M9 9v.01"></path><path d="M9 12v.01"></path><path d="M9 15v.01"></path><path d="M9 18v.01"></path></svg>
          </div>
          <h5 class="fw-semibold text-navy mb-1">No startup vendors found</h5>
          <p class="text-slate small mb-0">Try relaxing your search terms or view our all-products catalog.</p>
        </div>
      } @else {
        <div class="row g-4">
          @for (s of filteredList(); track s.id) {
            <div class="col-md-6 col-xl-4">
              <div class="vb-surface h-100">
                <div class="card-body p-4 d-flex flex-column h-100">

                  <div class="d-flex justify-content-between align-items-start mb-2">
                    <span class="badge bg-subtle text-navy border small">{{ s.industry || 'Technology' }}</span>
                    @if (s.verificationStatus === 'VERIFIED') {
                      <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill small d-inline-flex align-items-center gap-1">
                        <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><polyline points="20 6 9 17 4 12"></polyline></svg>
                        MCA Verified
                      </span>
                    }
                  </div>

                  <h5 class="fw-semibold text-navy mb-1">{{ s.name }}</h5>
                  <p class="text-slate small mb-3 flex-grow-1">{{ s.shortDescription }}</p>

                  <div class="d-flex justify-content-between small text-slate py-2 border-top border-bottom mb-3">
                    <span class="d-inline-flex align-items-center gap-1">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 10c0 7-9 13-9 13s-9-6-9-13a9 9 0 0 1 18 0z"></path><circle cx="12" cy="10" r="3"></circle></svg>
                      {{ s.city || 'India' }}, {{ s.state || 'IN' }}
                    </span>
                    <span class="font-mono">Team: {{ s.teamSize || '10-50' }}</span>
                  </div>

                  <div class="d-flex flex-wrap gap-2 mt-auto">
                    <a routerLink="/customer/products" class="btn btn-outline-navy btn-sm flex-grow-1">
                      Products
                    </a>
                    <a
                      [routerLink]="['/customer/messages']"
                      [queryParams]="{ partnerId: s.founderId, partnerName: s.founderName, startupName: s.name, startupLogo: s.logoUrl }"
                      class="btn btn-navy btn-sm flex-grow-1 text-center d-inline-flex align-items-center justify-content-center gap-1">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                      Message
                    </a>
                    <a
                      [routerLink]="['/customer/demos']"
                      class="btn btn-gold btn-sm flex-grow-1 text-center d-inline-flex align-items-center justify-content-center gap-1">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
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
