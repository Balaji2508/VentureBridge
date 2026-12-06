import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { User } from '../models/auth.models';
import { Startup } from '../models/startup.models';
import {
  PaymentAuditLogRecord,
  PaymentReceipt,
  SubscriptionPlan,
  SubscriptionRecord
} from '../models/payment.models';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface PlatformStats {
  totalUsers: number;
  totalFounders: number;
  totalInvestors: number;
  totalCustomers: number;
  totalStartups: number;
  verifiedStartups: number;
  featuredStartups?: number;
  pendingVerifications: number;
  openReports?: number;
  activeSubscriptions?: number;
  totalPitchRequests?: number;
  totalEnquiries?: number;
  totalProducts: number;
  totalAppointments: number;
  totalRevenue?: number;
  totalRevenueInr: number;
}

export interface AdminUserDetailResponse {
  user: User;
  startups: Startup[];
}

export interface AdminReportItem {
  id: number;
  referenceId?: string;
  category?: string;
  reporterName: string;
  reporterEmail?: string;
  reporterRole?: string;
  targetEntity: string;
  reason: string;
  details?: string;
  status: string;
  adminNotes?: string;
  adminResponse?: string;
  createdAt: string;
}

@Injectable({
  providedIn: 'root'
})
export class AdminService {
  private http = inject(HttpClient);
  private apiUrl = `${environment.apiUrl}/admin`;

  getStats(): Observable<ApiResponse<PlatformStats>> {
    return this.http.get<ApiResponse<PlatformStats>>(`${this.apiUrl}/stats`);
  }

  getUsers(role?: string, search?: string, page = 0, size = 15, status?: string): Observable<ApiResponse<any>> {
    let params = new HttpParams().set('page', page.toString()).set('size', size.toString());
    if (role) params = params.set('role', role);
    if (status) params = params.set('status', status);
    if (search) params = params.set('search', search);

    return this.http.get<ApiResponse<any>>(`${this.apiUrl}/users`, { params });
  }

  getUserDetails(id: number): Observable<ApiResponse<AdminUserDetailResponse>> {
    return this.http.get<ApiResponse<AdminUserDetailResponse>>(`${this.apiUrl}/users/${id}/details`);
  }

  updateUserDetails(id: number, body: Record<string, any>): Observable<ApiResponse<User>> {
    return this.http.put<ApiResponse<User>>(`${this.apiUrl}/users/${id}`, body);
  }

  updateUserStatus(id: number, active: boolean, verified: boolean): Observable<ApiResponse<User>> {
    return this.http.put<ApiResponse<User>>(`${this.apiUrl}/users/${id}/status`, { isActive: active, isVerified: verified });
  }

  moderateStartup(id: number, isVerified: boolean, isFeatured: boolean, isPublished: boolean): Observable<ApiResponse<Startup>> {
    return this.http.put<ApiResponse<Startup>>(`${this.apiUrl}/startups/${id}/moderate`, {
      isVerified,
      isFeatured,
      isPublished
    });
  }

  getRecentPayments(size = 100, status?: string, search?: string): Observable<ApiResponse<PaymentReceipt[]>> {
    let params = new HttpParams().set('size', size.toString());
    if (status && status !== 'ALL') params = params.set('status', status);
    if (search && search.trim()) params = params.set('search', search.trim());
    return this.http.get<ApiResponse<PaymentReceipt[]>>(`${this.apiUrl}/payments`, { params });
  }

  getPendingPaymentRequests(): Observable<ApiResponse<PaymentReceipt[]>> {
    return this.http.get<ApiResponse<PaymentReceipt[]>>(`${this.apiUrl}/billing/pending-requests`);
  }

  confirmManualPayment(
    txId: number,
    body: { paymentMethod: string; paymentReference: string; notes?: string }
  ): Observable<ApiResponse<PaymentReceipt>> {
    return this.http.post<ApiResponse<PaymentReceipt>>(`${this.apiUrl}/billing/payments/${txId}/confirm`, body);
  }

  updatePaymentStatus(
    txId: number,
    status: 'FAILED' | 'REFUNDED',
    notes?: string
  ): Observable<ApiResponse<PaymentReceipt>> {
    return this.http.post<ApiResponse<PaymentReceipt>>(`${this.apiUrl}/billing/payments/${txId}/status`, {
      status,
      notes
    });
  }

  getPaymentAuditLogs(): Observable<ApiResponse<PaymentAuditLogRecord[]>> {
    return this.http.get<ApiResponse<PaymentAuditLogRecord[]>>(`${this.apiUrl}/billing/audit-logs`);
  }

  getAllSubscriptions(): Observable<ApiResponse<SubscriptionRecord[]>> {
    return this.http.get<ApiResponse<SubscriptionRecord[]>>(`${this.apiUrl}/subscriptions`);
  }

  updateSubscriptionStatus(id: number, status: 'RENEW' | 'CANCELLED' | 'EXPIRED' | 'ACTIVE'): Observable<ApiResponse<SubscriptionRecord>> {
    return this.http.put<ApiResponse<SubscriptionRecord>>(`${this.apiUrl}/subscriptions/${id}/status`, { status });
  }

  updatePlanPricing(id: number, priceMonthly: number, priceAnnual: number): Observable<ApiResponse<SubscriptionPlan>> {
    return this.http.put<ApiResponse<SubscriptionPlan>>(`${this.apiUrl}/plans/${id}`, { priceMonthly, priceAnnual });
  }

  getReports(): Observable<ApiResponse<AdminReportItem[]>> {
    return this.http.get<ApiResponse<AdminReportItem[]>>(`${this.apiUrl}/reports`);
  }

  updateReportStatus(
    id: number,
    status: string,
    body?: { adminResponse?: string; adminNotes?: string }
  ): Observable<ApiResponse<AdminReportItem>> {
    return this.http.put<ApiResponse<AdminReportItem>>(`${this.apiUrl}/reports/${id}/status`, body || {}, {
      params: { status }
    });
  }
}
