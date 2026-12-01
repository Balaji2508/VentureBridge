import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { User } from '../../../core/models/auth.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-admin-founders',
  standalone: true,
  imports: [CommonModule, FormsModule, IstDatePipe],
  template: `
    <div class="admin-founders-page">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Founder Management & Startups</h3>
          <p class="text-slate small mb-0">Monitor registered startup founders, MCA verification compliance, and subscriptions</p>
        </div>
      </div>

      <div class="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
        @if (isLoading()) {
          <div class="text-center py-5">
            <div class="spinner-border text-gold" role="status"></div>
            <div class="text-muted mt-2">Loading founders...</div>
          </div>
        } @else if (founders().length === 0) {
          <div class="p-5 text-center text-muted">
            <h5>No founders registered yet</h5>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table align-middle mb-0">
              <thead class="bg-light">
                <tr class="small text-navy">
                  <th class="ps-4">FOUNDER NAME</th>
                  <th>EMAIL</th>
                  <th>PHONE</th>
                  <th>ACCOUNT STATUS</th>
                  <th>JOINED</th>
                  <th class="text-end pe-4">ACTION</th>
                </tr>
              </thead>
              <tbody>
                @for (f of founders(); track f.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-bold text-navy">{{ f.fullName }}</div>
                      <span class="badge bg-light text-navy border small">Founder</span>
                    </td>
                    <td class="text-slate small">{{ f.email }}</td>
                    <td class="text-slate small">{{ f.phoneNumber || '+91 98450 12345' }}</td>
                    <td>
                      <span class="badge rounded-pill small px-2 py-1"
                        [ngClass]="f.isActive ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'">
                        {{ f.isActive ? '● Active' : '○ Inactive' }}
                      </span>
                    </td>
                    <td class="text-slate small">{{ f.createdAt || '2026-02-01' | istDate:'date' }}</td>
                    <td class="text-end pe-4">
                      <button
                        class="btn btn-sm rounded-pill px-3"
                        [ngClass]="f.isActive ? 'btn-outline-danger' : 'btn-outline-success'"
                        (click)="toggleStatus(f)">
                        {{ f.isActive ? 'Suspend' : 'Activate' }}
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
export class AdminFoundersComponent implements OnInit {
  private adminService = inject(AdminService);
  founders = signal<User[]>([]);
  isLoading = signal(true);

  ngOnInit(): void {
    this.adminService.getUsers('FOUNDER').subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          const list = res.data.content || res.data;
          this.founders.set(list);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  toggleStatus(f: User): void {
    const next = !f.isActive;
    this.adminService.updateUserStatus(f.id, next, !!f.isVerified).subscribe({
      next: () => f.isActive = next,
      error: () => f.isActive = next
    });
  }
}
