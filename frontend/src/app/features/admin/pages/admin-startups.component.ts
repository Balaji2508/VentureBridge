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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Startup Governance & Moderation</h3>
          <p class="text-slate small mb-0">Review listed ventures, toggle publish states, feature high-performers, and verify statutory records</p>
        </div>
        <div class="mt-3 mt-md-0">
          <a routerLink="/admin/verifications" class="btn btn-gold btn-sm rounded-pill px-3">
            📋 Startup Verification Requests
          </a>
        </div>
      </div>

      <div class="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
        @if (isLoading()) {
          <div class="text-center py-5">
            <div class="spinner-border text-primary" role="status"></div>
            <div class="text-muted mt-2">Loading startup directory...</div>
          </div>
        } @else if (startups().length === 0) {
          <div class="p-5 text-center text-muted">
            <h5>No startups submitted yet</h5>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table align-middle mb-0">
              <thead class="bg-light">
                <tr class="small text-navy">
                  <th class="ps-4">STARTUP ENTITY</th>
                  <th>SECTOR & STAGE</th>
                  <th>VALUATION (PRE)</th>
                  <th>TARGET RAISE</th>
                  <th>MCA CIN STATUS</th>
                  <th>VISIBILITY</th>
                  <th class="text-end pe-4">MODERATION ACTIONS</th>
                </tr>
              </thead>
              <tbody>
                @for (s of startups(); track s.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-bold text-navy">{{ s.name }}</div>
                      <small class="text-muted font-monospace">{{ s.cinLlpin || 'CIN Pending' }}</small>
                    </td>
                    <td>
                      <div class="text-navy small fw-semibold">{{ s.industry || 'Technology' }}</div>
                      <small class="text-slate">{{ s.fundingStage || 'SEED' }}</small>
                    </td>
                    <td class="text-navy small fw-bold">
                      {{ s.valuation || 100000000 | inrCurrency }}
                    </td>
                    <td class="text-gold small fw-bold">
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
                        <span class="badge rounded-pill small" [ngClass]="s.isPublished ? 'bg-primary-subtle text-primary' : 'bg-light text-muted border'">
                          {{ s.isPublished ? 'Published' : 'Draft / Hidden' }}
                        </span>
                        @if (s.isFeatured) {
                          <span class="badge bg-warning-subtle text-warning-emphasis rounded-pill small">⭐ Featured</span>
                        }
                      </div>
                    </td>
                    <td class="text-end pe-4">
                      <div class="d-inline-flex gap-1">
                        <button
                          class="btn btn-sm rounded-pill px-2 py-1"
                          [ngClass]="s.isFeatured ? 'btn-outline-warning' : 'btn-outline-secondary'"
                          (click)="toggleFeatured(s)"
                          [title]="s.isFeatured ? 'Remove featured' : 'Feature startup'">
                          {{ s.isFeatured ? '★ Featured' : '☆ Feature' }}
                        </button>
                        <button
                          class="btn btn-sm rounded-pill px-2 py-1"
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
