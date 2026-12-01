import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

export interface SupportTicketMessage {
  id: number;
  ticketId: number;
  senderId: number;
  senderName: string;
  senderEmail: string;
  senderRole: string;
  message: string;
  attachmentUrl?: string;
  attachmentName?: string;
  createdAt: string;
}

export interface SupportTicket {
  id: number;
  referenceId: string;
  requesterId: number;
  requesterName: string;
  requesterEmail: string;
  requesterRole: string;
  category: string;
  subject: string;
  description: string;
  attachmentUrl?: string;
  attachmentName?: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'WAITING_FOR_USER' | 'RESOLVED' | 'CLOSED' | string;
  assignedAdminName?: string;
  adminNotes?: string;
  messages: SupportTicketMessage[];
  createdAt: string;
  updatedAt: string;
}

export interface ComplaintReport {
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
  adminResponse?: string;
  createdAt: string;
}

export const SUPPORT_CATEGORIES = [
  { value: 'ACCOUNT_LOGIN', label: 'Account & Login' },
  { value: 'STARTUP_REGISTRATION', label: 'Startup Registration' },
  { value: 'VERIFICATION', label: 'Verification' },
  { value: 'SUBSCRIPTION_PAYMENTS', label: 'Subscription & Payments' },
  { value: 'APPOINTMENTS_MEETINGS', label: 'Appointments & Meetings' },
  { value: 'MESSAGING', label: 'Messaging' },
  { value: 'TECHNICAL_ISSUES', label: 'Technical Issues' },
  { value: 'OTHER', label: 'Other' }
] as const;

export const SUPPORT_STATUSES = [
  'OPEN',
  'IN_PROGRESS',
  'WAITING_FOR_USER',
  'RESOLVED',
  'CLOSED'
] as const;

@Injectable({
  providedIn: 'root'
})
export class SupportService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  uploadAttachment(file: File): Observable<ApiResponse<{ fileUrl: string; originalName: string; size: string }>> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<ApiResponse<{ fileUrl: string; originalName: string; size: string }>>(
      `${this.apiUrl}/files/upload`,
      formData
    );
  }

  createTicket(payload: {
    category: string;
    subject: string;
    description: string;
    attachmentUrl?: string;
    attachmentName?: string;
  }): Observable<ApiResponse<SupportTicket>> {
    return this.http.post<ApiResponse<SupportTicket>>(`${this.apiUrl}/support/tickets`, payload);
  }

  getMyTickets(): Observable<ApiResponse<SupportTicket[]>> {
    return this.http.get<ApiResponse<SupportTicket[]>>(`${this.apiUrl}/support/tickets`);
  }

  getMyTicketDetail(id: number): Observable<ApiResponse<SupportTicket>> {
    return this.http.get<ApiResponse<SupportTicket>>(`${this.apiUrl}/support/tickets/${id}`);
  }

  replyAsUser(
    id: number,
    payload: { message: string; attachmentUrl?: string; attachmentName?: string }
  ): Observable<ApiResponse<SupportTicket>> {
    return this.http.post<ApiResponse<SupportTicket>>(`${this.apiUrl}/support/tickets/${id}/reply`, payload);
  }

  submitComplaint(payload: {
    category: string;
    reason: string;
    details: string;
    reportedStartupId?: number;
    reportedUserId?: number;
  }): Observable<ApiResponse<ComplaintReport>> {
    return this.http.post<ApiResponse<ComplaintReport>>(`${this.apiUrl}/reports`, payload);
  }

  getMyComplaints(): Observable<ApiResponse<ComplaintReport[]>> {
    return this.http.get<ApiResponse<ComplaintReport[]>>(`${this.apiUrl}/reports/my`);
  }

  // Admin endpoints
  getAdminTickets(filters?: {
    status?: string;
    role?: string;
    category?: string;
    search?: string;
  }): Observable<ApiResponse<SupportTicket[]>> {
    let params = new HttpParams();
    if (filters?.status && filters.status !== 'ALL') params = params.set('status', filters.status);
    if (filters?.role && filters.role !== 'ALL') params = params.set('role', filters.role);
    if (filters?.category && filters.category !== 'ALL') params = params.set('category', filters.category);
    if (filters?.search?.trim()) params = params.set('search', filters.search.trim());
    return this.http.get<ApiResponse<SupportTicket[]>>(`${this.apiUrl}/admin/support-tickets`, { params });
  }

  getAdminTicketDetail(id: number): Observable<ApiResponse<SupportTicket>> {
    return this.http.get<ApiResponse<SupportTicket>>(`${this.apiUrl}/admin/support-tickets/${id}`);
  }

  replyAsAdmin(
    id: number,
    payload: { message: string; status?: string; adminNotes?: string; attachmentUrl?: string; attachmentName?: string }
  ): Observable<ApiResponse<SupportTicket>> {
    return this.http.post<ApiResponse<SupportTicket>>(`${this.apiUrl}/admin/support-tickets/${id}/reply`, payload);
  }

  updateTicketStatus(
    id: number,
    payload: { status: string; adminNotes?: string }
  ): Observable<ApiResponse<SupportTicket>> {
    return this.http.put<ApiResponse<SupportTicket>>(`${this.apiUrl}/admin/support-tickets/${id}/status`, payload);
  }

  formatCategory(code: string): string {
    const found = SUPPORT_CATEGORIES.find(c => c.value === code);
    return found ? found.label : (code || 'Other').replace(/_/g, ' ');
  }

  resolveAttachmentUrl(path?: string): string {
    if (!path) return '';
    if (path.startsWith('http://') || path.startsWith('https://')) return path;
    const base = this.apiUrl.replace('/api/v1', '');
    return `${base}${path.startsWith('/') ? '' : '/'}${path}`;
  }
}
