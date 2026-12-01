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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Saved Startups & Watchlist</h3>
          <p class="text-slate small mb-0">Track shortlisted ventures, monitor round progress, and review updates</p>
        </div>
        <div class="mt-3 mt-md-0">
          <a routerLink="/investor/explore" class="btn btn-gold btn-sm rounded-pill px-3">
            + Discover More Startups
          </a>
        </div>
      </div>

      @if (savedStartups().length === 0) {
        <div class="card border-0 shadow-sm rounded-4 p-5 text-center bg-white">
          <div class="fs-1 text-muted mb-3">⭐</div>
          <h5 class="fw-bold text-navy">No startups shortlisted yet</h5>
          <p class="text-slate small mb-3">Browse our startup directory and click the star icon to save high-potential ventures to your watchlist.</p>
          <a routerLink="/investor/explore" class="btn btn-outline-secondary btn-sm mx-auto rounded-pill px-4">
            Explore Startups
          </a>
        </div>
      } @else {
        <div class="row g-4">
          @for (s of savedStartups(); track s.id) {
            <div class="col-md-6 col-xl-4">
              <div class="card border-0 shadow-sm rounded-4 h-100 bg-white">
                <div class="card-body p-4 d-flex flex-column">
                  <div class="d-flex justify-content-between align-items-start mb-2">
                    <span class="badge bg-light text-navy border small">{{ s.industry }}</span>
                    <button class="btn btn-sm text-danger p-0 border-0" (click)="removeSaved(s.id)" title="Remove from watchlist">
                      ✕ Remove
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
