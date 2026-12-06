import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AdminService } from '../../../core/services/admin.service';
import { User } from '../../../core/models/auth.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { RoleDisplayPipe, getRoleBadgeClass } from '../../../shared/pipes/role-display.pipe';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule, IstDatePipe, RoleDisplayPipe],
  template: `
    <div class="admin-users-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Identity &amp; RBAC</span>
          <h1 class="vb-page-title">User Management &amp; Access Control</h1>
          <p class="vb-page-subtitle">Oversee registered founders, accredited investors, enterprise buyers, and administrators</p>
        </div>
        <div>
          <span class="badge bg-primary-subtle text-primary border border-primary-subtle rounded-pill px-3 py-2">
            Active RBAC Enforcement
          </span>
        </div>
      </div>

      <!-- Filters & Search -->
      <div class="vb-surface p-3 mb-4">
        <div class="row g-3 align-items-center">
          <div class="col-md-5">
            <div class="input-group">
              <span class="input-group-text bg-transparent border-end-0 text-muted">
                <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              </span>
              <input
                type="text"
                class="form-control border-start-0 ps-0"
                placeholder="Search by full name, email address, or phone..."
                [(ngModel)]="searchQuery"
                (ngModelChange)="onFilterChange()" />
            </div>
          </div>
          <div class="col-md-4">
            <select class="form-select" [(ngModel)]="selectedRole" (ngModelChange)="onFilterChange()">
              <option value="">All User Roles</option>
              <option value="FOUNDER">Founders</option>
              <option value="INVESTOR">Investors</option>
              <option value="CUSTOMER">Enterprise Customers</option>
              <option value="ADMIN">SuperAdmins</option>
            </select>
          </div>
          <div class="col-md-3 text-md-end">
            <span class="text-muted small">Total Found: <strong class="text-navy font-mono">{{ users().length }}</strong></span>
          </div>
        </div>
      </div>

      <!-- Users Table -->
      <div class="vb-surface overflow-hidden">
        @if (isLoading()) {
          <div class="p-4">
            @for (i of [1,2,3,4]; track i) {
              <div class="vb-skeleton mb-2" style="height: 52px;"></div>
            }
          </div>
        } @else if (users().length === 0) {
          <div class="vb-empty-state">
            <h5 class="fw-semibold text-navy mb-0">No users match the selected criteria</h5>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table vb-table align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-4">User Details</th>
                  <th>Role</th>
                  <th>Contact Info</th>
                  <th>Account Status</th>
                  <th>Joined Date</th>
                  <th class="text-end pe-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (u of users(); track u.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-semibold text-navy">{{ u.fullName }}</div>
                      <small class="text-muted">{{ u.email }}</small>
                    </td>
                    <td>
                      <span class="badge rounded-pill small px-3 py-1" [ngClass]="getRoleBadge(u.primaryRole)">
                        {{ u.primaryRole | roleDisplay }}
                      </span>
                    </td>
                    <td class="text-slate small font-mono">
                      {{ u.phoneNumber || '—' }}
                    </td>
                    <td>
                      <span class="badge rounded-pill small px-2 py-1"
                        [ngClass]="u.isActive ? 'bg-success-subtle text-success' : 'bg-danger-subtle text-danger'">
                        {{ u.isActive ? 'Active' : 'Suspended' }}
                      </span>
                    </td>
                    <td class="text-slate small">
                      {{ u.createdAt || '2026-01-15' | istDate:'date' }}
                    </td>
                    <td class="text-end pe-4">
                      <button
                        class="btn btn-sm rounded-pill px-3"
                        [ngClass]="u.isActive ? 'btn-outline-danger' : 'btn-outline-success'"
                        (click)="toggleUserStatus(u)">
                        {{ u.isActive ? 'Deactivate' : 'Activate' }}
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
export class AdminUsersComponent implements OnInit {
  private adminService = inject(AdminService);

  users = signal<User[]>([]);
  isLoading = signal(true);
  searchQuery = '';
  selectedRole = '';

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.adminService.getUsers(this.selectedRole || undefined, this.searchQuery || undefined).subscribe({
      next: (res: any) => {
        if (res.success && res.data) {
          const list = res.data.content || res.data;
          this.users.set(list);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  onFilterChange(): void {
    this.loadUsers();
  }

  getRoleBadge(role: string): string {
    return getRoleBadgeClass(role);
  }

  toggleUserStatus(u: User): void {
    const newStatus = !u.isActive;
    this.adminService.updateUserStatus(u.id, newStatus, !!u.isVerified).subscribe({
      next: () => {
        u.isActive = newStatus;
      },
      error: () => {
        u.isActive = newStatus;
      }
    });
  }
}
