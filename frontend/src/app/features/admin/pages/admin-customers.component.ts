import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { User } from '../../../core/models/auth.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-admin-customers',
  standalone: true,
  imports: [CommonModule, FormsModule, IstDatePipe],
  template: `
    <div class="admin-customers-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Procurement Accounts</span>
          <h1 class="vb-page-title">Customer &amp; Enterprise Buyer Management</h1>
          <p class="vb-page-subtitle">Manage enterprise procurement users, RFP volume, and verified corporate buyers</p>
        </div>
      </div>

      <div class="vb-surface overflow-hidden">
        @if (isLoading()) {
          <div class="p-4">
            @for (i of [1,2,3]; track i) {
              <div class="vb-skeleton mb-2" style="height: 50px;"></div>
            }
          </div>
        } @else if (customers().length === 0) {
          <div class="vb-empty-state">
            <h5 class="fw-semibold text-navy mb-0">No enterprise customers registered yet</h5>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table vb-table align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-4">Enterprise Buyer</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Status</th>
                  <th>Registered</th>
                  <th class="text-end pe-4">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (c of customers(); track c.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-semibold text-navy">{{ c.fullName }}</div>
                      <span class="badge bg-warning-subtle text-warning-emphasis small">Enterprise Partner</span>
                    </td>
                    <td class="text-slate small">{{ c.email }}</td>
                    <td class="text-slate small font-mono">{{ c.phoneNumber || '—' }}</td>
                    <td>
                      <span class="badge rounded-pill small px-2 py-1"
                        [ngClass]="c.isActive ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'">
                        {{ c.isActive ? 'Active' : 'Suspended' }}
                      </span>
                    </td>
                    <td class="text-slate small font-mono">{{ c.createdAt || '2026-02-10' | istDate:'date' }}</td>
                    <td class="text-end pe-4">
                      <button
                        class="btn btn-sm px-3"
                        [ngClass]="c.isActive ? 'btn-outline-danger' : 'btn-outline-success'"
                        (click)="toggleStatus(c)">
                        {{ c.isActive ? 'Suspend' : 'Activate' }}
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
export class AdminCustomersComponent implements OnInit {
  private adminService = inject(AdminService);
  customers = signal<User[]>([]);
  isLoading = signal(true);

  ngOnInit(): void {
    this.adminService.getUsers('CUSTOMER').subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          const list = res.data.content || res.data;
          this.customers.set(list);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  toggleStatus(c: User): void {
    const next = !c.isActive;
    this.adminService.updateUserStatus(c.id, next, !!c.isVerified).subscribe({
      next: () => c.isActive = next,
      error: () => c.isActive = next
    });
  }
}
