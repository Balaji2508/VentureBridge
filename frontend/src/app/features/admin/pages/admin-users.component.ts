import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute } from '@angular/router';
import { AdminService, AdminUserDetailResponse } from '../../../core/services/admin.service';
import { User } from '../../../core/models/auth.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { RoleDisplayPipe, getRoleBadgeClass } from '../../../shared/pipes/role-display.pipe';
import { StatusBadgeComponent } from '../../../shared/components/status-badge/status-badge.component';

type UserRoleTab = 'FOUNDER' | 'INVESTOR' | 'CUSTOMER';

@Component({
  selector: 'app-admin-users',
  standalone: true,
  imports: [CommonModule, FormsModule, IstDatePipe, RoleDisplayPipe, StatusBadgeComponent],
  template: `
    <div class="admin-users-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Identity &amp; Access Control</span>
          <h1 class="vb-page-title">User Management</h1>
          <p class="vb-page-subtitle">Manage registered Founders, Investors, and Enterprise Customers from one consolidated console</p>
        </div>

        <div class="vb-segmented" role="tablist" aria-label="User role tabs">
          <button
            type="button"
            role="tab"
            class="btn btn-sm"
            [class.active]="activeRoleTab() === 'FOUNDER'"
            (click)="selectTab('FOUNDER')">
            Founders
          </button>
          <button
            type="button"
            role="tab"
            class="btn btn-sm"
            [class.active]="activeRoleTab() === 'INVESTOR'"
            (click)="selectTab('INVESTOR')">
            Investors
          </button>
          <button
            type="button"
            role="tab"
            class="btn btn-sm"
            [class.active]="activeRoleTab() === 'CUSTOMER'"
            (click)="selectTab('CUSTOMER')">
            Customers
          </button>
        </div>
      </div>

      @if (feedback()) {
        <div class="alert border-0 rounded-4 shadow-sm py-2 px-3 mb-3 small d-flex justify-content-between align-items-center"
             [ngClass]="feedback()!.type === 'error' ? 'alert-danger' : 'alert-success'">
          <span>{{ feedback()!.text }}</span>
          <button type="button" class="btn-close btn-sm" (click)="feedback.set(null)"></button>
        </div>
      }

      <!-- Filters & Search -->
      <div class="vb-surface p-3 mb-4">
        <div class="row g-3 align-items-center">
          <div class="col-md-5">
            <div class="input-group input-group-sm">
              <span class="input-group-text">
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
              </span>
              <input
                type="text"
                class="form-control"
                placeholder="Search by full name, email address, or phone..."
                [(ngModel)]="searchQuery"
                (ngModelChange)="onFilterChange()" />
            </div>
          </div>

          <div class="col-md-3">
            <select class="form-select form-select-sm" [(ngModel)]="selectedStatus" (ngModelChange)="onFilterChange()" aria-label="Filter by account status">
              <option value="ALL">All Account Statuses</option>
              <option value="ACTIVE">Active Accounts</option>
              <option value="INACTIVE">Suspended / Inactive</option>
            </select>
          </div>

          <div class="col-md-4 d-flex justify-content-md-end align-items-center gap-3">
            <span class="text-muted small">
              Total in view: <strong class="text-navy font-mono">{{ totalElements() }}</strong>
            </span>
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
            <h5 class="fw-semibold text-navy mb-1">No {{ activeRoleLabel() }}s Found</h5>
            <p class="text-slate small mb-0">No user accounts match the current filter criteria.</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table vb-table table-hover align-middle mb-0 small">
              <thead>
                <tr>
                  <th class="ps-4">User Details</th>
                  <th>Role</th>
                  <th>Phone</th>
                  <th>Account Status</th>
                  <th>Registered (IST)</th>
                  <th class="text-end pe-4">Actions</th>
                </tr>
              </thead>
              <tbody>
                @for (u of users(); track u.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-semibold text-navy">{{ u.fullName || (u.firstName + ' ' + u.lastName) }}</div>
                      <small class="text-muted">{{ u.email }}</small>
                    </td>
                    <td>
                      <span class="badge rounded-pill small px-3 py-1" [ngClass]="getRoleBadge(u.primaryRole)">
                        {{ u.primaryRole | roleDisplay }}
                      </span>
                    </td>
                    <td class="text-slate font-mono">
                      {{ u.phoneNumber || u.phone || '—' }}
                    </td>
                    <td>
                      <span class="badge rounded-pill small px-2 py-1"
                        [ngClass]="u.isActive ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-danger-subtle text-danger border border-danger-subtle'">
                        {{ u.isActive ? 'Active' : 'Suspended' }}
                      </span>
                    </td>
                    <td class="text-slate font-mono">
                      {{ u.createdAt | istDate:'date' }}
                    </td>
                    <td class="text-end pe-4">
                      <div class="d-inline-flex flex-wrap justify-content-end gap-1">
                        <button type="button" class="btn btn-outline-navy btn-sm" (click)="openDetailModal(u)">
                          Details
                        </button>
                        <button type="button" class="btn btn-pill-subtle btn-sm" (click)="openEditModal(u)">
                          Edit
                        </button>
                        <button
                          type="button"
                          class="btn btn-sm"
                          [ngClass]="u.isActive ? 'btn-outline-danger' : 'btn-outline-success'"
                          (click)="toggleUserStatus(u)">
                          {{ u.isActive ? 'Deactivate' : 'Activate' }}
                        </button>
                      </div>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <!-- Pagination Footer -->
          <div class="p-3 border-top d-flex flex-wrap justify-content-between align-items-center gap-2 small">
            <span class="text-slate font-mono">Page {{ currentPage() + 1 }} of {{ Math.max(1, totalPages()) }}</span>
            <div class="d-flex gap-2">
              <button
                type="button"
                class="btn btn-pill-subtle btn-sm px-3"
                [disabled]="currentPage() === 0"
                (click)="prevPage()">
                ← Previous
              </button>
              <button
                type="button"
                class="btn btn-pill-subtle btn-sm px-3"
                [disabled]="currentPage() + 1 >= totalPages()"
                (click)="nextPage()">
                Next →
              </button>
            </div>
          </div>
        }
      </div>

      <!-- User Detail Modal (Includes Associated Startups for Founders) -->
      @if (detailUser()) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 680px; max-height: 88vh; overflow-y: auto;">
            <div class="d-flex justify-content-between align-items-start pb-3 border-bottom mb-3">
              <div>
                <span class="badge rounded-pill small px-2 py-1 mb-1" [ngClass]="getRoleBadge(detailUser()!.primaryRole)">
                  {{ detailUser()!.primaryRole | roleDisplay }}
                </span>
                <h5 class="font-serif fw-bold text-navy mb-0">{{ detailUser()!.fullName || (detailUser()!.firstName + ' ' + detailUser()!.lastName) }}</h5>
                <small class="text-slate">{{ detailUser()!.email }}</small>
              </div>
              <button type="button" class="btn-close" (click)="closeDetailModal()"></button>
            </div>

            <div class="vb-subtle-card p-3 rounded-4 border small mb-3">
              <div class="row g-2">
                <div class="col-sm-6"><strong>Phone:</strong> {{ detailUser()!.phoneNumber || detailUser()!.phone || '—' }}</div>
                <div class="col-sm-6"><strong>Account Status:</strong> {{ detailUser()!.isActive ? 'Active' : 'Suspended' }}</div>
                <div class="col-sm-6"><strong>City / State:</strong> {{ detailUser()!.city || '—' }}, {{ detailUser()!.state || '—' }}</div>
                <div class="col-sm-6"><strong>PIN Code:</strong> {{ detailUser()!.pincode || '—' }}</div>
                <div class="col-sm-6"><strong>GSTIN:</strong> {{ detailUser()!.gstin || '—' }}</div>
                <div class="col-sm-6"><strong>Registered:</strong> {{ detailUser()!.createdAt | istDate:'datetime' }}</div>
                @if (detailUser()!.businessAddress) {
                  <div class="col-12"><strong>Business Address:</strong> {{ detailUser()!.businessAddress }}</div>
                }
              </div>
            </div>

            @if ((detailUser()!.primaryRole || '').includes('FOUNDER')) {
              <div class="mb-3">
                <h6 class="fw-semibold text-navy small mb-2">Associated Startups ({{ detailStartups().length }})</h6>
                @if (isLoadingDetail()) {
                  <div class="vb-skeleton" style="height: 60px;"></div>
                } @else if (detailStartups().length === 0) {
                  <div class="vb-subtle-card p-3 rounded-3 border small text-slate">No startups registered under this founder yet.</div>
                } @else {
                  <div class="d-flex flex-column gap-2">
                    @for (st of detailStartups(); track st.id) {
                      <div class="vb-subtle-card p-3 rounded-3 border small d-flex justify-content-between align-items-center gap-2">
                        <div>
                          <div class="fw-semibold text-navy">{{ st.name }}</div>
                          <div class="text-slate" style="font-size: 0.74rem;">
                            {{ st.industry }} • {{ st.fundingStage || 'Seed' }} • {{ st.city || 'India' }}
                          </div>
                        </div>
                        <app-status-badge [status]="st.verificationStatus || 'PENDING'"></app-status-badge>
                      </div>
                    }
                  </div>
                }
              </div>
            }

            <div class="d-flex justify-content-end gap-2 pt-3 border-top">
              <button type="button" class="btn btn-outline-navy btn-sm px-3" (click)="switchDetailToEdit()">Edit User</button>
              <button type="button" class="btn btn-pill-subtle btn-sm px-3" (click)="closeDetailModal()">Close</button>
            </div>
          </div>
        </div>
      }

      <!-- Edit User Modal -->
      @if (editingUser()) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 560px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <h5 class="font-serif fw-bold text-navy mb-0">Edit User Account</h5>
              <button type="button" class="btn-close" (click)="editingUser.set(null)"></button>
            </div>

            <div class="row g-3 small mb-3">
              <div class="col-md-6">
                <label class="form-label fw-semibold text-navy">First Name</label>
                <input type="text" class="form-control" [(ngModel)]="editForm.firstName" />
              </div>
              <div class="col-md-6">
                <label class="form-label fw-semibold text-navy">Last Name</label>
                <input type="text" class="form-control" [(ngModel)]="editForm.lastName" />
              </div>
              <div class="col-md-6">
                <label class="form-label fw-semibold text-navy">Phone</label>
                <input type="text" class="form-control" [(ngModel)]="editForm.phone" />
              </div>
              <div class="col-md-6">
                <label class="form-label fw-semibold text-navy">GSTIN</label>
                <input type="text" class="form-control font-mono text-uppercase" maxlength="15" [(ngModel)]="editForm.gstin" />
              </div>
              <div class="col-md-4">
                <label class="form-label fw-semibold text-navy">City</label>
                <input type="text" class="form-control" [(ngModel)]="editForm.city" />
              </div>
              <div class="col-md-4">
                <label class="form-label fw-semibold text-navy">State</label>
                <input type="text" class="form-control" [(ngModel)]="editForm.state" />
              </div>
              <div class="col-md-4">
                <label class="form-label fw-semibold text-navy">PIN Code</label>
                <input type="text" class="form-control font-mono" maxlength="6" [(ngModel)]="editForm.pincode" />
              </div>
              <div class="col-12">
                <label class="form-label fw-semibold text-navy">Business Address</label>
                <input type="text" class="form-control" [(ngModel)]="editForm.businessAddress" />
              </div>
            </div>

            <div class="d-flex justify-content-end gap-2 pt-3 border-top">
              <button type="button" class="btn btn-pill-subtle px-3" (click)="editingUser.set(null)">Cancel</button>
              <button type="button" class="btn btn-gold px-4" [disabled]="isSavingEdit()" (click)="saveUserEdit()">
                {{ isSavingEdit() ? 'Saving...' : 'Save Changes' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `
})
export class AdminUsersComponent implements OnInit {
  private adminService = inject(AdminService);
  private route = inject(ActivatedRoute);
  readonly Math = Math;

  activeRoleTab = signal<UserRoleTab>('FOUNDER');
  users = signal<User[]>([]);
  isLoading = signal(true);
  searchQuery = '';
  selectedStatus = 'ALL';
  currentPage = signal(0);
  totalPages = signal(1);
  totalElements = signal(0);
  feedback = signal<{ type: 'success' | 'error'; text: string } | null>(null);

  detailUser = signal<User | null>(null);
  detailStartups = signal<any[]>([]);
  isLoadingDetail = signal(false);

  editingUser = signal<User | null>(null);
  isSavingEdit = signal(false);
  editForm = {
    firstName: '',
    lastName: '',
    phone: '',
    city: '',
    state: '',
    pincode: '',
    gstin: '',
    businessAddress: ''
  };

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      const tab = String(params['tab'] || '').toLowerCase();
      if (tab === 'investors' || tab === 'investor') {
        this.activeRoleTab.set('INVESTOR');
      } else if (tab === 'customers' || tab === 'customer') {
        this.activeRoleTab.set('CUSTOMER');
      } else if (tab === 'founders' || tab === 'founder') {
        this.activeRoleTab.set('FOUNDER');
      }
      this.currentPage.set(0);
      this.loadUsers();
    });
  }

  activeRoleLabel(): string {
    switch (this.activeRoleTab()) {
      case 'INVESTOR': return 'Investor';
      case 'CUSTOMER': return 'Customer';
      default: return 'Founder';
    }
  }

  selectTab(tab: UserRoleTab): void {
    this.activeRoleTab.set(tab);
    this.currentPage.set(0);
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading.set(true);
    this.adminService.getUsers(this.activeRoleTab(), this.searchQuery, this.currentPage(), 12, this.selectedStatus).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.users.set(res.data.content || []);
          this.totalPages.set(res.data.totalPages || 1);
          this.totalElements.set(res.data.totalElements ?? (res.data.content?.length || 0));
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }

  onFilterChange(): void {
    this.currentPage.set(0);
    this.loadUsers();
  }

  prevPage(): void {
    if (this.currentPage() > 0) {
      this.currentPage.update(p => p - 1);
      this.loadUsers();
    }
  }

  nextPage(): void {
    if (this.currentPage() + 1 < this.totalPages()) {
      this.currentPage.update(p => p + 1);
      this.loadUsers();
    }
  }

  getRoleBadge(role: string): string {
    return getRoleBadgeClass(role);
  }

  toggleUserStatus(u: User): void {
    const newActive = !u.isActive;
    this.adminService.updateUserStatus(u.id, newActive, !!u.isVerified).subscribe({
      next: (res) => {
        if (res.success) {
          u.isActive = newActive;
          this.feedback.set({ type: 'success', text: `${u.fullName || u.email} is now ${newActive ? 'Active' : 'Suspended'}.` });
        }
      },
      error: (err) => {
        this.feedback.set({ type: 'error', text: err?.error?.message || 'Unable to update user status.' });
      }
    });
  }

  openDetailModal(u: User): void {
    this.detailUser.set(u);
    this.detailStartups.set([]);
    this.isLoadingDetail.set(true);
    this.adminService.getUserDetails(u.id).subscribe({
      next: (res: { success: boolean; data: AdminUserDetailResponse }) => {
        this.isLoadingDetail.set(false);
        if (res.success && res.data) {
          this.detailUser.set(res.data.user);
          this.detailStartups.set(res.data.startups || []);
        }
      },
      error: () => this.isLoadingDetail.set(false)
    });
  }

  closeDetailModal(): void {
    this.detailUser.set(null);
    this.detailStartups.set([]);
  }

  switchDetailToEdit(): void {
    const u = this.detailUser();
    if (!u) return;
    this.closeDetailModal();
    this.openEditModal(u);
  }

  openEditModal(u: User): void {
    this.editingUser.set(u);
    this.editForm = {
      firstName: u.firstName || '',
      lastName: u.lastName || '',
      phone: u.phoneNumber || u.phone || '',
      city: u.city || '',
      state: u.state || '',
      pincode: u.pincode || '',
      gstin: u.gstin || '',
      businessAddress: u.businessAddress || ''
    };
  }

  saveUserEdit(): void {
    const u = this.editingUser();
    if (!u) return;
    this.isSavingEdit.set(true);
    this.adminService.updateUserDetails(u.id, this.editForm).subscribe({
      next: (res) => {
        this.isSavingEdit.set(false);
        this.editingUser.set(null);
        this.feedback.set({ type: 'success', text: `Updated profile details for ${res.data?.fullName || u.email}.` });
        this.loadUsers();
      },
      error: (err) => {
        this.isSavingEdit.set(false);
        this.feedback.set({ type: 'error', text: err?.error?.message || 'Unable to save user edits.' });
      }
    });
  }
}
