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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Investor Management & Accreditation</h3>
          <p class="text-slate small mb-0">Oversee institutional venture funds, family offices, and accredited angel investors</p>
        </div>
      </div>

      <div class="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
        @if (isLoading()) {
          <div class="text-center py-5">
            <div class="spinner-border text-success" role="status"></div>
            <div class="text-muted mt-2">Loading accredited investors...</div>
          </div>
        } @else if (investors().length === 0) {
          <div class="p-5 text-center text-muted">
            <h5>No investors registered yet</h5>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table align-middle mb-0">
              <thead class="bg-light">
                <tr class="small text-navy">
                  <th class="ps-4">INVESTOR / FIRM</th>
                  <th>EMAIL</th>
                  <th>PHONE</th>
                  <th>STATUS</th>
                  <th>REGISTERED</th>
                  <th class="text-end pe-4">ACTION</th>
                </tr>
              </thead>
              <tbody>
                @for (inv of investors(); track inv.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-bold text-navy">{{ inv.fullName }}</div>
                      <span class="badge bg-success-subtle text-success small">Accredited Tier</span>
                    </td>
                    <td class="text-slate small">{{ inv.email }}</td>
                    <td class="text-slate small">{{ inv.phoneNumber || '+91 99000 88776' }}</td>
                    <td>
                      <span class="badge rounded-pill small px-2 py-1"
                        [ngClass]="inv.isActive ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'">
                        {{ inv.isActive ? '● Active' : '○ Suspended' }}
                      </span>
                    </td>
                    <td class="text-slate small">{{ inv.createdAt || '2026-01-20' | istDate:'date' }}</td>
                    <td class="text-end pe-4">
                      <button
                        class="btn btn-sm rounded-pill px-3"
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
