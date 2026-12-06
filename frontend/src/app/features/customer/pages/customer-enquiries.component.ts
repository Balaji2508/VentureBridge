import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-customer-enquiries',
  standalone: true,
  imports: [CommonModule, RouterModule, IstDatePipe],
  template: `
    <div class="customer-enquiries-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Procurement Requests</span>
          <h1 class="vb-page-title">My Product Enquiries &amp; RFPs</h1>
          <p class="vb-page-subtitle">Track procurement requests, custom quote responses, and vendor answers</p>
        </div>
      </div>

      <div class="vb-surface overflow-hidden">
        @if (isLoading()) {
          <div class="p-4">
            @for (i of [1,2,3]; track i) {
              <div class="vb-skeleton mb-2" style="height: 54px;"></div>
            }
          </div>
        } @else if (enquiries().length === 0) {
          <div class="vb-empty-state">
            <div class="vb-empty-icon">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>
            </div>
            <h5 class="fw-semibold text-navy mb-1">No inquiries sent yet</h5>
            <p class="text-slate small mb-0">When you submit RFPs or product questions, their responses will appear here.</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table vb-table align-middle mb-0">
              <thead>
                <tr>
                  <th class="ps-4">Product / Startup</th>
                  <th>Inquiry Details</th>
                  <th>Status</th>
                  <th>Date Sent</th>
                  <th class="text-end pe-4">Action</th>
                </tr>
              </thead>
              <tbody>
                @for (enq of enquiries(); track enq.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-semibold text-navy">{{ enq.product?.name || enq.productName || 'Enterprise Solution' }}</div>
                      <small class="text-gold fw-medium">{{ enq.startup?.name || enq.startupName || 'Startup Vendor' }}</small>
                    </td>
                    <td>
                      <p class="text-slate small mb-0" style="max-width: 450px;">{{ enq.message }}</p>
                    </td>
                    <td>
                      <span class="badge rounded-pill small px-3 py-1"
                        [ngClass]="enq.status === 'REPLIED' ? 'bg-success-subtle text-success border border-success-subtle' : 'bg-warning-subtle text-warning-emphasis border border-warning-subtle'">
                        {{ enq.status || 'NEW' }}
                      </span>
                    </td>
                    <td class="text-slate small font-mono">
                      {{ enq.createdAt | istDate:'date' }}
                    </td>
                    <td class="text-end pe-4">
                      <a
                        [routerLink]="['/customer/messages']"
                        [queryParams]="{ partnerId: enq.startup?.founderId, partnerName: enq.startup?.founderName || enq.startup?.name, startupName: enq.startup?.name }"
                        class="btn btn-outline-navy btn-sm d-inline-flex align-items-center gap-1 text-decoration-none">
                        <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                        Message
                      </a>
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
export class CustomerEnquiriesComponent implements OnInit {
  private http = inject(HttpClient);
  enquiries = signal<any[]>([]);
  isLoading = signal(true);

  ngOnInit(): void {
    this.http.get<any>(`${environment.apiUrl}/customer/enquiries`).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.enquiries.set(res.data);
        }
        this.isLoading.set(false);
      },
      error: () => this.isLoading.set(false)
    });
  }
}
