import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { User } from '../../../core/models/auth.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-admin-investors',
  standalone: true,
  imports: [CommonModule, FormsModule, IstDatePipe],
  template: `
    <div class="admin-investors-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Capital Accounts</span>
          <h1 class="vb-page-title">Investor Management &amp; Accreditation</h1>
          <p class="vb-page-subtitle">Oversee institutional venture funds, family offices, and accredited angel investors</p>
        </div>
      </div>

      <div class="vb-surface overflow-hidden">
        @if (isLoading()) {
          <div class="p-4">
            @for (i of [1,2,3]; track i) {
              <div class="vb-skeleton mb-2" style="height: 50px;"></div>
            }
          </div>
        } @else if (investors().length === 0) {
          <div class="vb-empty-state">
            <h5 class="fw-semibold text-navy mb-0">No investors registered yet</h5>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table vb-table align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-4">Investor / Firm</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th class="text-end pe-4">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (inv of investors(); track inv.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-semibold text-navy">{{ inv.fullName }}</div>
                      <span class="badge bg-success-subtle text-success small">Accredited Tier</span>
                    </td>
                    <td class="text-slate small">{{ inv.email }}</td>
                    <td class="text-slate small font-mono">{{ inv.phoneNumber || '—' }}</td>
                    <td>
                      <span class="badge rounded-pill small px-2 py-1"
                        [ngClass]="inv.isActive ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'">
                        {{ inv.isActive ? 'Active' : 'Suspended' }}
                      </span>
                    </td>
                    <td class="text-slate small font-mono">{{ inv.createdAt || '2026-01-20' | istDate:'date' }}</td>
                    <td class="text-end pe-4">
                      <button
                        class="btn btn-sm px-3"
                        [ngClass]="inv.isActive ? 'btn-outline-danger' : 'btn-outline-success'"
                        (click)="toggleStatus(inv)">
                        {{ inv.isActive ? 'Suspend' : 'Activate' }}
                      </button>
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
export class AdminInvestorsComponent implements OnInit {
  private adminService = inject(AdminService);
  investors = signal<User[]>([]);
  isLoading = signal(true);

  ngOnInit(): void {
    this.adminService.getUsers('INVESTOR').subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          const list = res.data.content || res.data;
          this.investors.set(list);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  toggleStatus(inv: User): void {
    const next = !inv.isActive;
    this.adminService.updateUserStatus(inv.id, next, !!inv.isVerified).subscribe({
      next: () => inv.isActive = next,
      error: () => inv.isActive = next
    });
  }
}
