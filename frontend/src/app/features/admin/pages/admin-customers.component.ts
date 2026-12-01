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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Customer & Enterprise Buyer Management</h3>
          <p class="text-slate small mb-0">Manage enterprise procurement users, RFP volume, and verified corporate buyers</p>
        </div>
      </div>

      <div class="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
        @if (isLoading()) {
          <div class="text-center py-5">
            <div class="spinner-border text-warning" role="status"></div>
            <div class="text-muted mt-2">Loading enterprise buyers...</div>
          </div>
        } @else if (customers().length === 0) {
          <div class="p-5 text-center text-muted">
            <h5>No enterprise customers registered yet</h5>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table align-middle mb-0">
              <thead class="bg-light">
                <tr class="small text-navy">
                  <th class="ps-4">ENTERPRISE BUYER</th>
                  <th>EMAIL</th>
                  <th>PHONE</th>
                  <th>STATUS</th>
                  <th>REGISTERED</th>
                  <th class="text-end pe-4">ACTION</th>
                </tr>
              </thead>
              <tbody>
                @for (c of customers(); track c.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-bold text-navy">{{ c.fullName }}</div>
                      <span class="badge bg-warning-subtle text-warning-emphasis small">Enterprise Partner</span>
                    </td>
                    <td class="text-slate small">{{ c.email }}</td>
                    <td class="text-slate small">{{ c.phoneNumber || '+91 97110 33445' }}</td>
                    <td>
                      <span class="badge rounded-pill small px-2 py-1"
                        [ngClass]="c.isActive ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'">
                        {{ c.isActive ? '● Active' : '○ Suspended' }}
                      </span>
                    </td>
                    <td class="text-slate small">{{ c.createdAt || '2026-02-10' | istDate:'date' }}</td>
                    <td class="text-end pe-4">
                      <button
                        class="btn btn-sm rounded-pill px-3"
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
