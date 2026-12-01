import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  ProcurementQueryItem,
  ProcurementQuerySubmitRequest,
  ProcurementStatusUpdateRequest
} from '../models/procurement-query.models';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class ProcurementService {
  private http = inject(HttpClient);
  private customerUrl = `${environment.apiUrl}/customer/procurement-queries`;
  private adminUrl = `${environment.apiUrl}/admin/procurement-queries`;

  // Customer Methods
  submitQuery(request: ProcurementQuerySubmitRequest): Observable<ApiResponse<ProcurementQueryItem>> {
    return this.http.post<ApiResponse<ProcurementQueryItem>>(this.customerUrl, request);
  }

  getMyQueries(): Observable<ApiResponse<ProcurementQueryItem[]>> {
    return this.http.get<ApiResponse<ProcurementQueryItem[]>>(this.customerUrl);
  }

  getCustomerQuery(id: number): Observable<ApiResponse<ProcurementQueryItem>> {
    return this.http.get<ApiResponse<ProcurementQueryItem>>(`${this.customerUrl}/${id}`);
  }

  // Admin Methods
  getAdminQueries(status?: string, search?: string): Observable<ApiResponse<ProcurementQueryItem[]>> {
    let params = new HttpParams();
    if (status && status !== 'ALL') params = params.set('status', status);
    if (search && search.trim()) params = params.set('search', search.trim());
    return this.http.get<ApiResponse<ProcurementQueryItem[]>>(this.adminUrl, { params });
  }

  getAdminQuery(id: number): Observable<ApiResponse<ProcurementQueryItem>> {
    return this.http.get<ApiResponse<ProcurementQueryItem>>(`${this.adminUrl}/${id}`);
  }

  updateQueryStatus(id: number, request: ProcurementStatusUpdateRequest): Observable<ApiResponse<ProcurementQueryItem>> {
    return this.http.put<ApiResponse<ProcurementQueryItem>>(`${this.adminUrl}/${id}`, request);
  }
}
