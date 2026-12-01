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
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">My Product Enquiries & RFPs</h3>
          <p class="text-slate small mb-0">Track procurement requests, custom quote responses, and vendor answers</p>
        </div>
      </div>

      <div class="card border-0 shadow-sm rounded-4 bg-white overflow-hidden">
        @if (isLoading()) {
          <div class="text-center py-5">
            <div class="spinner-border text-gold" role="status"></div>
            <div class="text-muted mt-2">Loading procurement inquiries...</div>
          </div>
        } @else if (enquiries().length === 0) {
          <div class="p-5 text-center text-muted">
            <div class="fs-1 mb-2">✉️</div>
            <h5>No inquiries sent yet</h5>
            <p class="small">When you submit RFPs or product questions, their responses will appear here.</p>
          </div>
        } @else {
          <div class="table-responsive">
            <table class="table align-middle mb-0">
              <thead class="bg-light">
                <tr class="small text-navy">
                  <th class="ps-4">PRODUCT / STARTUP</th>
                  <th>INQUIRY DETAILS</th>
                  <th>STATUS</th>
                  <th>DATE SENT</th>
                  <th class="text-end pe-4">ACTION</th>
                </tr>
              </thead>
              <tbody>
                @for (enq of enquiries(); track enq.id) {
                  <tr>
                    <td class="ps-4">
                      <div class="fw-bold text-navy">{{ enq.product?.name || enq.productName || 'Enterprise Solution' }}</div>
                      <small class="text-gold fw-semibold">{{ enq.startup?.name || enq.startupName || 'Startup Vendor' }}</small>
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
                    <td class="text-slate small">
                      {{ enq.createdAt | istDate:'date' }}
                    </td>
                    <td class="text-end pe-4">
                      <a
                        [routerLink]="['/customer/messages']"
                        [queryParams]="{ partnerId: enq.startup?.founderId, partnerName: enq.startup?.founderName || enq.startup?.name, startupName: enq.startup?.name }"
                        class="btn btn-outline-primary btn-sm rounded-pill px-3 py-1 text-decoration-none">
                        💬 Message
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
