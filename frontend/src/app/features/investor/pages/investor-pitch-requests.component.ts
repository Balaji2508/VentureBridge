import { Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { DomSanitizer, SafeResourceUrl } from '@angular/platform-browser';
import { PitchRequestService } from '../../../core/services/pitch-request.service';
import { StartupService } from '../../../core/services/startup.service';
import { PitchRequest } from '../../../core/models/pitch-request.models';
import { StartupDocument } from '../../../core/models/startup.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-investor-pitch-requests',
  standalone: true,
  imports: [CommonModule, RouterModule, IstDatePipe, StatusBadgeComponent],
  template: `
    <div class="investor-pitch-requests-page">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <span class="badge-gold-subtle mb-2 d-inline-block">Deal Flow Vault</span>
          <h3 class="font-serif fw-bold text-navy mb-1">Pitch Deck &amp; Deal Room Requests</h3>
          <p class="text-slate small mb-0">Track submitted pitch requests, founder approvals, confidential pitch decks, and pitch sessions</p>
        </div>
        <div class="mt-3 mt-md-0">
          <a routerLink="/investor/explore" class="btn btn-gold btn-sm rounded-pill px-4 py-2">
            + Request New Pitch Session
          </a>
        </div>
      </div>

      @if (deckError()) {
        <div class="alert alert-warning border-0 rounded-4 shadow-sm py-2 px-3 mb-3 small d-flex justify-content-between align-items-center">
          <span>{{ deckError() }}</span>
          <button type="button" class="btn-close btn-sm" (click)="deckError.set(null)"></button>
        </div>
      }

      <div class="card border-0 shadow-sm rounded-4 vb-dash-card overflow-hidden">
        @if (isLoading()) {
          <div class="text-center py-5">
            <div class="spinner-border text-gold" role="status"></div>
            <div class="text-muted small mt-2">Loading pitch deck requests...</div>
          </div>
        } @else if (requests().length === 0) {
          <div class="text-center py-5 text-muted">
            <div class="fs-1 mb-2">📂</div>
            <h5 class="fw-bold text-navy">No pitch requests sent yet</h5>
            <p class="text-slate small mb-3">Explore MCA-verified Indian startups and submit a pitch session request to access confidential deal rooms.</p>
            <a routerLink="/investor/explore" class="btn btn-outline-navy btn-sm rounded-pill px-4">Explore Verified Startups</a>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table table-hover align-middle mb-0">
              <thead class="bg-light">
                <tr class="small text-navy">
                  <th class="ps-4">STARTUP ENTITY</th>
                  <th>FOUNDER</th>
                  <th>TARGET CHECK SIZE</th>
                  <th>PREFERRED DATE (IST)</th>
                  <th>STATUS</th>
                  <th class="text-end pe-4">MEETING / PITCH DECK</th>
                </tr>
              </thead>
              <tbody>
                @for (req of requests(); track req.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-bold text-navy">{{ req.startupName }}</div>
                      <small class="text-slate">{{ req.meetingType || 'Online Pitch' }}</small>
                    </td>
                    <td>
                      <div class="fw-semibold text-navy small">{{ req.founderName }}</div>
                      <small class="text-muted" style="font-size: 0.72rem;">{{ req.founderEmail }}</small>
                    </td>
                    <td>
                      <span class="badge bg-light text-navy border font-monospace">{{ req.investmentRange || 'Custom Mandate' }}</span>
                    </td>
                    <td class="text-slate small">
                      {{ req.preferredDate ? (req.preferredDate | istDate:'datetime') : (req.createdAt | istDate:'date') }}
                    </td>
                    <td>
                      <app-status-badge [status]="req.status"></app-status-badge>
                    </td>
                    <td class="text-end pe-4">
                      <div class="d-inline-flex flex-wrap justify-content-end gap-2">
                        @if (req.status === 'ACCEPTED' || req.status === 'COMPLETED') {
                          <button type="button" class="btn btn-outline-navy btn-sm rounded-pill px-3" (click)="openApprovedDeck(req)">
                            📑 View Pitch Deck
                          </button>
                        }
                        @if (req.status === 'ACCEPTED' && req.meetingLink) {
                          <a [href]="req.meetingLink" target="_blank" rel="noopener noreferrer" class="btn btn-outline-success btn-sm rounded-pill px-3">
                            Join Pitch Room ↗
                          </a>
                        } @else if (req.status === 'REVOKED') {
                          <span class="text-danger small fw-semibold">🔒 {{ req.revocationReason || 'Access revoked by founder' }}</span>
                        } @else if (req.status === 'REJECTED') {
                          <span class="text-muted small">{{ req.responseNotes || 'Declined by founder' }}</span>
                        } @else if (req.status === 'PENDING') {
                          <span class="text-muted small">⏳ Awaiting Founder Review</span>
                        }
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        }
      </div>

      <!-- Approved Investor Pitch Deck Modal -->
      @if (activeDeckStartupName()) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 900px; width: 95%;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <div>
                <h5 class="fw-bold text-navy mb-0">{{ activeDeckStartupName() }} – Approved Pitch Deck</h5>
                @if (activeDeck(); as d) {
                  <small class="text-slate">{{ d.title }} (v{{ d.versionNumber || 1 }}) • {{ d.originalFilename || 'pitch-deck.pdf' }}</small>
                }
              </div>
              <div class="d-flex gap-2">
                @if (activeDeck(); as d) {
                  <button type="button" class="btn btn-gold btn-sm rounded-pill px-3" (click)="downloadApprovedDeck(d)">
                    📥 Download PDF
                  </button>
                }
                <button type="button" class="btn-close" (click)="closeDeckModal()"></button>
              </div>
            </div>

            @if (isLoadingDeck()) {
              <div class="text-center py-5">
                <div class="spinner-border text-gold" role="status"></div>
                <div class="small text-slate mt-2">Decrypting and loading confidential presentation...</div>
              </div>
            } @else if (previewPdfUrl()) {
              <iframe [src]="previewPdfUrl()!" title="Approved Startup Pitch Deck" class="w-100 rounded-3 border" style="height: 540px;"></iframe>
            } @else {
              <div class="text-center py-5 text-slate small">
                The founder has not uploaded an active PDF pitch deck yet.
              </div>
            }
          </div>
        </div>
      }
    </div>
  `
})
export class InvestorPitchRequestsComponent implements OnInit, OnDestroy {
  private pitchRequestService = inject(PitchRequestService);
  private startupService = inject(StartupService);
  private sanitizer = inject(DomSanitizer);

  requests = signal<PitchRequest[]>([]);
  isLoading = signal(true);
  deckError = signal<string | null>(null);

  activeDeckStartupName = signal<string | null>(null);
  activeDeck = signal<StartupDocument | null>(null);
  isLoadingDeck = signal(false);
  previewPdfUrl = signal<SafeResourceUrl | null>(null);
  private currentObjectUrl: string | null = null;

  ngOnInit(): void {
    this.pitchRequestService.getInvestorPitchRequests().subscribe({
      next: (res) => {
        this.isLoading.set(false);
        if (res.success && res.data) {
          this.requests.set(res.data);
        }
      },
      error: () => this.isLoading.set(false)
    });
  }

  ngOnDestroy(): void {
    this.revokeObjectUrl();
  }

  openApprovedDeck(req: PitchRequest): void {
    this.deckError.set(null);
    this.revokeObjectUrl();
    this.activeDeckStartupName.set(req.startupName);
    this.activeDeck.set(null);
    this.previewPdfUrl.set(null);
    this.isLoadingDeck.set(true);

    this.startupService.getInvestorPitchDecks(req.startupId).subscribe({
      next: (res) => {
        const list = res.success && res.data ? res.data : [];
        if (list.length === 0 || !list[0].id) {
          this.isLoadingDeck.set(false);
          return;
        }
        const deck = list[0];
        this.activeDeck.set(deck);
        this.startupService.fetchPitchDeckBlob(deck.id!, false).subscribe({
          next: (blob) => {
            this.isLoadingDeck.set(false);
            this.currentObjectUrl = URL.createObjectURL(blob);
            this.previewPdfUrl.set(this.sanitizer.bypassSecurityTrustResourceUrl(this.currentObjectUrl));
          },
          error: (err) => {
            this.isLoadingDeck.set(false);
            this.deckError.set(err?.error?.message || 'Unable to load pitch deck PDF.');
            this.closeDeckModal();
          }
        });
      },
      error: (err) => {
        this.isLoadingDeck.set(false);
        this.deckError.set(err?.error?.message || 'Pitch deck access restricted.');
        this.closeDeckModal();
      }
    });
  }

  downloadApprovedDeck(deck: StartupDocument): void {
    if (!deck.id) return;
    this.startupService.fetchPitchDeckBlob(deck.id, true).subscribe({
      next: (blob) => {
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = deck.originalFilename || `${deck.title.replace(/\s+/g, '_')}.pdf`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      }
    });
  }

  closeDeckModal(): void {
    this.activeDeckStartupName.set(null);
    this.activeDeck.set(null);
    this.previewPdfUrl.set(null);
    this.revokeObjectUrl();
  }

  private revokeObjectUrl(): void {
    if (this.currentObjectUrl) {
      URL.revokeObjectURL(this.currentObjectUrl);
      this.currentObjectUrl = null;
    }
  }
}
