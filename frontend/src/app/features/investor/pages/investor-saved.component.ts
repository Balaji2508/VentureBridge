import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { StartupService } from '../../../core/services/startup.service';
import { Startup } from '../../../core/models/startup.models';
import { InrCurrencyPipe } from '../../../shared/pipes/inr-currency.pipe';

@Component({
  selector: 'app-investor-saved',
  standalone: true,
  imports: [CommonModule, RouterModule, InrCurrencyPipe],
  template: `
    <div class="investor-saved-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Watchlist</span>
          <h1 class="vb-page-title">Saved Startups &amp; Watchlist</h1>
          <p class="vb-page-subtitle">Track shortlisted ventures, monitor round progress, and review updates</p>
        </div>
        <div>
          <a routerLink="/investor/explore" class="btn btn-gold btn-sm d-inline-flex align-items-center gap-1">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5"><line x1="12" y1="5" x2="12" y2="19"></line><line x1="5" y1="12" x2="19" y2="12"></line></svg>
            Discover More Startups
          </a>
        </div>
      </div>

      @if (savedStartups().length === 0) {
        <div class="vb-surface vb-empty-state">
          <div class="vb-empty-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"></polygon></svg>
          </div>
          <h5 class="fw-semibold text-navy mb-1">No startups shortlisted yet</h5>
          <p class="text-slate small mb-3">Browse the startup directory and bookmark high-potential ventures to track them here.</p>
          <a routerLink="/investor/explore" class="btn btn-outline-navy btn-sm mx-auto">
            Explore Startups
          </a>
        </div>
      } @else {
        <div class="row g-4">
          @for (s of savedStartups(); track s.id) {
            <div class="col-md-6 col-xl-4">
              <div class="vb-surface h-100">
                <div class="card-body p-4 d-flex flex-column h-100">
                  <div class="d-flex justify-content-between align-items-start mb-2">
                    <span class="badge bg-subtle text-navy border small">{{ s.industry }}</span>
                    <button class="btn btn-sm text-danger p-0 border-0 d-inline-flex align-items-center gap-1" (click)="removeSaved(s.id)" title="Remove from watchlist">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>
                      Remove
                    </button>
                  </div>

                  <h5 class="fw-bold text-navy mb-1">{{ s.name }}</h5>
                  <p class="text-slate small mb-3 flex-grow-1">{{ s.shortDescription }}</p>

                  <div class="p-3 bg-light rounded-3 mb-3 small">
                    <div class="d-flex justify-content-between mb-1">
                      <span class="text-muted">Target Funding:</span>
                      <strong class="text-gold">{{ s.fundingAmountRequired || 15000000 | inrCurrency }}</strong>
                    </div>
                    <div class="d-flex justify-content-between">
                      <span class="text-muted">Stage:</span>
                      <strong class="text-navy">{{ s.fundingStage || 'SEED' }}</strong>
                    </div>
                  </div>

                  <div class="d-flex gap-2 mt-auto">
                    <a routerLink="/investor/appointments" class="btn btn-gold btn-sm w-100 rounded-pill">
                      Schedule Pitch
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
export class InvestorSavedComponent implements OnInit {
  private startupService = inject(StartupService);
  savedStartups = signal<Startup[]>([]);

  ngOnInit(): void {
    this.loadSaved();
  }

  loadSaved(): void {
    this.startupService.getSavedStartups().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.savedStartups.set(res.data);
        }
      }
    });
  }

  removeSaved(id: number): void {
    this.savedStartups.update(list => list.filter(s => s.id !== id));
    this.startupService.unsaveStartup(id).subscribe();
  }
}
