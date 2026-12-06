import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminService } from '../../../core/services/admin.service';
import { StartupService } from '../../../core/services/startup.service';
import { Startup } from '../../../core/models/startup.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-admin-startups',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, InrCurrencyPipe],
  template: `
    <div class="admin-startups-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Venture Directory</span>
          <h1 class="vb-page-title">Startup Governance &amp; Moderation</h1>
          <p class="vb-page-subtitle">Review listed ventures, toggle publish states, feature high-performers, and verify statutory records</p>
        </div>
        <div>
          <a routerLink="/admin/verifications" class="btn btn-gold btn-sm d-inline-flex align-items-center gap-1">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M9 11l3 3L22 4"></path><path d="M21 12v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11"></path></svg>
            Verification Requests
          </a>
        </div>
      </div>

      <div class="vb-surface overflow-hidden">
        @if (isLoading()) {
          <div class="p-4">
            @for (i of [1,2,3,4]; track i) {
              <div class="vb-skeleton mb-2" style="height: 54px;"></div>
            }
          </div>
        } @else if (startups().length === 0) {
          <div class="vb-empty-state">
            <h5 class="fw-semibold text-navy mb-0">No startups submitted yet</h5>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table vb-table align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-4">Startup Entity</th>
                  <th>Sector &amp; Stage</th>
                  <th>Valuation (Pre)</th>
                  <th>Target Raise</th>
                  <th>MCA CIN Status</th>
                  <th>Visibility</th>
                  <th class="text-end pe-4">Moderation</th>
                </tr>
              </thead>
              <tbody>
                @for (s of startups(); track s.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-semibold text-navy">{{ s.name }}</div>
                      <small class="text-muted font-mono">{{ s.cinLlpin || 'CIN Pending' }}</small>
                    </td>
                    <td>
                      <div class="text-navy small fw-semibold">{{ s.industry || 'Technology' }}</div>
                      <small class="text-slate">{{ s.fundingStage || 'SEED' }}</small>
                    </td>
                    <td class="text-navy small fw-semibold font-mono">
                      {{ s.valuation || 100000000 | inrCurrency }}
                    </td>
                    <td class="text-gold small fw-semibold font-mono">
                      {{ s.fundingAmountRequired || 15000000 | inrCurrency }}
                    </td>
                    <td>
                      <span class="badge rounded-pill small px-3 py-1"
                        [ngClass]="s.verificationStatus === 'VERIFIED' ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-warning-subtle text-warning-emphasis border border-warning-subtle'">
                        {{ s.verificationStatus || 'NOT_SUBMITTED' }}
                      </span>
                    </td>
                    <td>
                      <div class="d-flex flex-column gap-1">
                        <span class="badge rounded-pill small" [ngClass]="s.isPublished ? 'bg-primary-subtle text-primary' : 'bg-subtle text-muted border'">
                          {{ s.isPublished ? 'Published' : 'Draft / Hidden' }}
                        </span>
                        @if (s.isFeatured) {
                          <span class="badge bg-warning-subtle text-warning-emphasis rounded-pill small">Featured</span>
                        }
                      </div>
                    </td>
                    <td class="text-end pe-4">
                      <div class="d-inline-flex gap-1">
                        <button
                          class="btn btn-sm px-2 py-1"
                          [ngClass]="s.isFeatured ? 'btn-outline-warning' : 'btn-outline-navy'"
                          (click)="toggleFeatured(s)"
                          [title]="s.isFeatured ? 'Remove featured' : 'Feature startup'">
                          {{ s.isFeatured ? 'Featured' : 'Feature' }}
                        </button>
                        <button
                          class="btn btn-sm px-2 py-1"
                          [ngClass]="s.isPublished ? 'btn-outline-danger' : 'btn-outline-success'"
                          (click)="togglePublished(s)">
                          {{ s.isPublished ? 'Unpublish' : 'Publish' }}
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>
    </div>
  `
})
export class AdminStartupsComponent implements OnInit {
  private adminService = inject(AdminService);
  private startupService = inject(StartupService);

  startups = signal<Startup[]>([]);
  isLoading = signal(true);

  ngOnInit(): void {
    this.loadStartups();
  }

  loadStartups(): void {
    this.startupService.getPublicStartups().subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          const list = res.data.content || res.data;
          this.startups.set(list);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  toggleFeatured(s: Startup): void {
    const nextFeatured = !s.isFeatured;
    this.adminService.moderateStartup(s.id, s.isVerified, nextFeatured, s.isPublished).subscribe({
      next: () => s.isFeatured = nextFeatured,
      error: () => s.isFeatured = nextFeatured
    });
  }

  togglePublished(s: Startup): void {
    const nextPublished = !s.isPublished;
    this.adminService.moderateStartup(s.id, s.isVerified, s.isFeatured, nextPublished).subscribe({
      next: () => s.isPublished = nextPublished,
      error: () => s.isPublished = nextPublished
    });
  }
}
