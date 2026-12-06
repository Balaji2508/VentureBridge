import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { StartupService } from '../../../core/services/startup.service';
import { StartupIdeaService } from '../../../core/services/startup-idea.service';
import { Startup } from '../../../core/models/startup.models';
import { CustomerStartupIdea } from '../../../core/models/startup-idea.models';

@Component({
  selector: 'app-customer-startups',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="customer-startups-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Verified Vendors &amp; Innovations</span>
          <h1 class="vb-page-title">Discover Startups &amp; Products</h1>
          <p class="vb-page-subtitle">Explore admin-approved startup ideas, enterprise B2B solutions, and verified Indian founders</p>
        </div>

        <div class="d-flex flex-wrap align-items-center gap-2">
          <div class="vb-segmented" role="tablist">
            <button
              type="button"
              class="btn btn-sm"
              [class.active]="activeTab() === 'ideas'"
              (click)="activeTab.set('ideas')">
              Approved Startup Ideas ({{ customerIdeas().length }})
            </button>
            <button
              type="button"
              class="btn btn-sm"
              [class.active]="activeTab() === 'vendors'"
              (click)="activeTab.set('vendors')">
              Verified Vendors ({{ allStartups().length }})
            </button>
          </div>
          <a routerLink="/customer/products" class="btn btn-gold btn-sm">
            Browse Product Catalog
          </a>
        </div>
      </div>

      <!-- Filters -->
      <div class="vb-surface p-3 mb-4">
        <div class="row g-3 align-items-center">
          <div class="col-md-5">
            <div class="input-group input-group-sm">
              <span class="input-group-text">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              </span>
              <input
                type="text"
                class="form-control"
                placeholder="Search by startup name, overview, industry, city..."
                [(ngModel)]="searchQuery" />
            </div>
          </div>
          <div class="col-md-3">
            <select class="form-select form-select-sm" [(ngModel)]="selectedIndustry">
              <option value="">All Industries &amp; Sectors</option>
              @for (ind of availableIndustries(); track ind) {
                <option [value]="ind">{{ ind }}</option>
              }
            </select>
          </div>
          <div class="col-md-2">
            <input
              type="text"
              class="form-control form-control-sm"
              placeholder="Location (e.g. Bengaluru)"
              [(ngModel)]="selectedLocation" />
          </div>
          <div class="col-md-2 text-md-end">
            <span class="text-muted small">
              <strong class="text-navy font-mono">
                {{ activeTab() === 'ideas' ? filteredIdeas().length : filteredVendors().length }}
              </strong>
              {{ activeTab() === 'ideas' ? 'ideas' : 'vendors' }}
            </span>
          </div>
        </div>
      </div>

      @if (isLoading()) {
        <div class="row g-4">
          @for (i of [1,2,3]; track i) {
            <div class="col-md-6 col-xl-4"><div class="vb-skeleton" style="height: 220px;"></div></div>
          }
        </div>
      } @else if (activeTab() === 'ideas') {
        <!-- TAB 1: ADMIN-APPROVED STARTUP IDEAS (Customer Privacy Safe) -->
        @if (filteredIdeas().length === 0) {
          <div class="vb-surface vb-empty-state">
            <div class="vb-empty-icon mb-2">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/></svg>
            </div>
            <h5 class="fw-semibold text-navy mb-1">No matching startup ideas found</h5>
            <p class="text-slate small mb-0">Try relaxing your search criteria or browse our live B2B product catalog.</p>
          </div>
        } @else {
          <div class="row g-4">
            @for (idea of filteredIdeas(); track idea.id) {
              <div class="col-md-6 col-xl-4">
                <div class="vb-surface h-100">
                  <div class="card-body p-4 d-flex flex-column h-100">
                    <div class="d-flex justify-content-between align-items-start gap-2 mb-2">
                      <span class="badge bg-subtle text-navy border small">{{ idea.industry || 'Technology' }}</span>
                      @if (idea.startupStage) {
                        <span class="badge bg-gold-subtle text-navy border rounded-pill small">{{ idea.startupStage }}</span>
                      }
                    </div>

                    <h5 class="font-serif fw-bold text-navy mb-1">{{ idea.startupName }}</h5>
                    @if (idea.tagline) {
                      <div class="text-gold small fw-medium mb-2">{{ idea.tagline }}</div>
                    }
                    <p class="text-slate small mb-3 flex-grow-1" style="display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;">
                      {{ idea.overview || idea.proposedSolution || idea.problemStatement }}
                    </p>

                    <div class="d-flex justify-content-between small text-slate py-2 border-top border-bottom mb-3">
                      <span>📍 {{ idea.location || 'India' }}</span>
                      <span class="font-mono">Team: {{ idea.teamSize || 1 }}</span>
                    </div>

                    <div class="d-flex flex-wrap gap-2 mt-auto">
                      <button type="button" class="btn btn-outline-navy btn-sm flex-grow-1" (click)="selectedIdea.set(idea)">
                        View Product Overview
                      </button>
                      <a routerLink="/customer/products" class="btn btn-outline-navy btn-sm">
                        Products
                      </a>
                      <a
                        routerLink="/customer/demos"
                        [queryParams]="idea.startupId ? { startupId: idea.startupId, founderId: idea.founderId, startupName: idea.startupName, schedule: '1' } : { founderId: idea.founderId, startupName: idea.startupName, schedule: '1' }"
                        class="btn btn-gold btn-sm d-inline-flex align-items-center justify-content-center gap-1">
                        Book Demo
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            }
          </div>
        }
      } @else {
        <!-- TAB 2: VERIFIED STARTUP VENDORS -->
        @if (filteredVendors().length === 0) {
          <div class="vb-surface vb-empty-state">
            <h5 class="fw-semibold text-navy mb-1">No startup vendors found</h5>
            <p class="text-slate small mb-0">Try relaxing your search terms or view our approved startup ideas.</p>
          </div>
        } @else {
          <div class="row g-4">
            @for (s of filteredVendors(); track s.id) {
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
                      <span>📍 {{ s.city || 'India' }}, {{ s.state || 'IN' }}</span>
                      <span class="font-mono">Team: {{ s.teamSize || '10-50' }}</span>
                    </div>

                    <div class="d-flex flex-wrap gap-2 mt-auto">
                      <a routerLink="/customer/products" class="btn btn-outline-navy btn-sm flex-grow-1">
                        Products
                      </a>
                      <a
                        routerLink="/customer/demos"
                        [queryParams]="{ startupId: s.id, founderId: s.founderId, startupName: s.name, schedule: '1' }"
                        class="btn btn-gold btn-sm flex-grow-1 text-center d-inline-flex align-items-center justify-content-center gap-1">
                        Book Demo
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            }
          </div>
        }
      }

      <!-- Customer-Safe Startup Idea Detail Modal (No Financial / Investment Exposure) -->
      @if (selectedIdea(); as d) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 760px; max-height: 88vh; overflow-y: auto;">
            <div class="d-flex justify-content-between align-items-start pb-3 border-bottom mb-3">
              <div>
                <div class="d-flex align-items-center gap-2 mb-1">
                  <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-1 small">Approved Innovation</span>
                  @if (d.industry) { <span class="badge bg-light text-navy border rounded-pill px-2 py-1 small">{{ d.industry }}</span> }
                </div>
                <h4 class="font-serif fw-bold text-navy mb-0">{{ d.startupName }}</h4>
                @if (d.tagline) { <div class="text-gold small mt-1">{{ d.tagline }}</div> }
              </div>
              <button type="button" class="btn-close" (click)="selectedIdea.set(null)"></button>
            </div>

            <div class="d-flex flex-column gap-3 small">
              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-1">Product &amp; Startup Overview</div>
                <p class="mb-1 text-slate">{{ d.overview || '—' }}</p>
                @if (d.uniqueValueProposition) { <p class="mb-0 text-slate"><strong>Value Proposition:</strong> {{ d.uniqueValueProposition }}</p> }
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-1">Problem Solved &amp; Key Capabilities</div>
                <p class="mb-1 text-slate"><strong>Problem:</strong> {{ d.problemStatement || '—' }}</p>
                <p class="mb-1 text-slate"><strong>Solution:</strong> {{ d.proposedSolution || '—' }}</p>
                @if (d.keyFeatures) { <p class="mb-1 text-slate"><strong>Key Features:</strong> {{ d.keyFeatures }}</p> }
                @if (d.userBenefits) { <p class="mb-0 text-slate"><strong>Customer Benefits:</strong> {{ d.userBenefits }}</p> }
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-1">Target Users &amp; Maturity</div>
                <p class="mb-1 text-slate"><strong>Target Users:</strong> {{ d.targetCustomers || d.targetAudience || '—' }}</p>
                <p class="mb-0 text-slate"><strong>Stage &amp; Adoption:</strong> {{ d.developmentStage || d.startupStage || '—' }} {{ d.existingUsers ? '• ' + d.existingUsers : '' }}</p>
              </div>

              <div class="p-3 rounded-3 vb-subtle-card border">
                <div class="fw-bold text-navy mb-1">Founder Overview</div>
                <p class="mb-0 text-slate">{{ d.founderName || 'Founder' }} ({{ d.founderRole || 'Leadership' }}) • {{ d.location || 'India' }} • Team Size: {{ d.teamSize || 1 }}</p>
              </div>
            </div>

            <div class="d-flex flex-wrap justify-content-end gap-2 mt-4 pt-3 border-top">
              <a routerLink="/customer/products" class="btn btn-outline-navy btn-sm rounded-pill px-3" (click)="selectedIdea.set(null)">
                Explore Products
              </a>
              <a
                routerLink="/customer/demos"
                [queryParams]="selectedIdea()!.startupId ? { startupId: selectedIdea()!.startupId, founderId: selectedIdea()!.founderId, startupName: selectedIdea()!.startupName, schedule: '1' } : { founderId: selectedIdea()!.founderId, startupName: selectedIdea()!.startupName, schedule: '1' }"
                class="btn btn-gold btn-sm rounded-pill px-4"
                (click)="selectedIdea.set(null)">
                Book Product Demo
              </a>
              <button type="button" class="btn btn-pill-subtle btn-sm px-3" (click)="selectedIdea.set(null)">Close</button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class CustomerStartupsComponent implements OnInit {
  private startupService = inject(StartupService);
  private ideaService = inject(StartupIdeaService);

  activeTab = signal<'ideas' | 'vendors'>('ideas');
  customerIdeas = signal<CustomerStartupIdea[]>([]);
  allStartups = signal<Startup[]>([]);
  selectedIdea = signal<CustomerStartupIdea | null>(null);
  isLoading = signal(true);

  searchQuery = '';
  selectedIndustry = '';
  selectedLocation = '';

  availableIndustries = computed(() => {
    const defaults = ['FinTech', 'Enterprise SaaS', 'SaaS / Enterprise AI', 'HealthTech', 'EdTech', 'Logistics', 'CleanTech'];
    const dynamic = [
      ...this.customerIdeas().map(i => (i.industry || '').trim()),
      ...this.allStartups().map(s => (s.industry || '').trim())
    ].filter(Boolean);
    return Array.from(new Set([...dynamic, ...defaults]));
  });

  filteredIdeas = computed(() => {
    const q = this.searchQuery.trim().toLowerCase();
    const ind = this.selectedIndustry.trim().toLowerCase();
    const loc = this.selectedLocation.trim().toLowerCase();

    return this.customerIdeas().filter(i => {
      if (ind && !(i.industry || '').toLowerCase().includes(ind)) return false;
      if (loc && !(i.location || '').toLowerCase().includes(loc)) return false;
      if (!q) return true;
      return (
        (i.startupName || '').toLowerCase().includes(q) ||
        (i.tagline || '').toLowerCase().includes(q) ||
        (i.overview || '').toLowerCase().includes(q) ||
        (i.proposedSolution || '').toLowerCase().includes(q)
      );
    });
  });

  filteredVendors = computed(() => {
    const q = this.searchQuery.trim().toLowerCase();
    const ind = this.selectedIndustry.trim().toLowerCase();
    const loc = this.selectedLocation.trim().toLowerCase();

    return this.allStartups().filter(s => {
      if (ind && !(s.industry || '').toLowerCase().includes(ind)) return false;
      if (loc && !(`${s.city || ''} ${s.state || ''}`.toLowerCase().includes(loc))) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        (s.shortDescription && s.shortDescription.toLowerCase().includes(q)) ||
        (s.industry && s.industry.toLowerCase().includes(q))
      );
    });
  });

  ngOnInit(): void {
    this.isLoading.set(true);
    forkJoin({
      ideas: this.ideaService.getCustomerIdeas().pipe(catchError(() => of(null))),
      vendors: this.startupService.getPublicStartups().pipe(catchError(() => of(null)))
    }).subscribe({
      next: ({ ideas, vendors }) => {
        this.isLoading.set(false);
        if (ideas?.success && ideas.data) {
          this.customerIdeas.set(ideas.data);
        }
        if (vendors?.success && vendors.data) {
          const list: Startup[] = (vendors.data as any).content || vendors.data || [];
          this.allStartups.set(list);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }
}
