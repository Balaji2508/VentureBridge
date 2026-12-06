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
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Accounts &amp; Ventures</span>
          <h1 class="vb-page-title">Founder Management &amp; Startups</h1>
          <p class="vb-page-subtitle">Monitor registered startup founders, MCA verification compliance, and subscriptions</p>
        </div>
      </div>

      <div class="vb-surface overflow-hidden">
        @if (isLoading()) {
          <div class="p-4">
            @for (i of [1,2,3]; track i) {
              <div class="vb-skeleton mb-2" style="height: 50px;"></div>
            }
          </div>
        } @else if (founders().length === 0) {
          <div class="vb-empty-state">
            <h5 class="fw-semibold text-navy mb-0">No founders registered yet</h5>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table vb-table align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-4">Founder Name</th>
                  <th>Email</th>
                  <th>Phone</th>
                  <th>Account Status</th>
                  <th>Joined</th>
                  <th class="text-end pe-4">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (f of founders(); track f.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-semibold text-navy">{{ f.fullName }}</div>
                      <span class="badge bg-subtle text-navy border small">Founder</span>
                    </td>
                    <td class="text-slate small">{{ f.email }}</td>
                    <td class="text-slate small font-mono">{{ f.phoneNumber || '—' }}</td>
                    <td>
                      <span class="badge rounded-pill small px-2 py-1"
                        [ngClass]="f.isActive ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'">
                        {{ f.isActive ? 'Active' : 'Inactive' }}
                      </span>
                    </td>
                    <td class="text-slate small font-mono">{{ f.createdAt || '2026-02-01' | istDate:'date' }}</td>
                    <td class="text-end pe-4">
                      <button
                        class="btn btn-sm px-3"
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
