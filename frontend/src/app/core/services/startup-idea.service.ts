import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  CustomerStartupIdea,
  StartupIdea,
  StartupIdeaUpsertRequest
} from '../models/startup-idea.models';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class StartupIdeaService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  // Founder
  getFounderIdeas(): Observable<ApiResponse<StartupIdea[]>> {
    return this.http.get<ApiResponse<StartupIdea[]>>(`${this.apiUrl}/founder/ideas`);
  }

  getFounderIdea(id: number): Observable<ApiResponse<StartupIdea>> {
    return this.http.get<ApiResponse<StartupIdea>>(`${this.apiUrl}/founder/ideas/${id}`);
  }

  createIdea(payload: StartupIdeaUpsertRequest): Observable<ApiResponse<StartupIdea>> {
    return this.http.post<ApiResponse<StartupIdea>>(`${this.apiUrl}/founder/ideas`, payload);
  }

  updateIdea(id: number, payload: StartupIdeaUpsertRequest): Observable<ApiResponse<StartupIdea>> {
    return this.http.put<ApiResponse<StartupIdea>>(`${this.apiUrl}/founder/ideas/${id}`, payload);
  }

  submitIdea(id: number): Observable<ApiResponse<StartupIdea>> {
    return this.http.post<ApiResponse<StartupIdea>>(`${this.apiUrl}/founder/ideas/${id}/submit`, {});
  }

  deleteIdea(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/founder/ideas/${id}`);
  }

  // Investor
  getInvestorIdeas(filters?: {
    search?: string;
    industry?: string;
    stage?: string;
    location?: string;
  }): Observable<ApiResponse<StartupIdea[]>> {
    let params = new HttpParams();
    if (filters?.search) params = params.set('search', filters.search);
    if (filters?.industry) params = params.set('industry', filters.industry);
    if (filters?.stage) params = params.set('stage', filters.stage);
    if (filters?.location) params = params.set('location', filters.location);
    return this.http.get<ApiResponse<StartupIdea[]>>(`${this.apiUrl}/investor/ideas`, { params });
  }

  getInvestorIdeaDetail(id: number): Observable<ApiResponse<StartupIdea>> {
    return this.http.get<ApiResponse<StartupIdea>>(`${this.apiUrl}/investor/ideas/${id}`);
  }

  expressInterest(id: number, notes?: string): Observable<ApiResponse<StartupIdea>> {
    return this.http.post<ApiResponse<StartupIdea>>(`${this.apiUrl}/investor/ideas/${id}/interest`, { notes: notes || '' });
  }

  // Customer
  getCustomerIdeas(filters?: {
    search?: string;
    industry?: string;
    stage?: string;
    location?: string;
  }): Observable<ApiResponse<CustomerStartupIdea[]>> {
    let params = new HttpParams();
    if (filters?.search) params = params.set('search', filters.search);
    if (filters?.industry) params = params.set('industry', filters.industry);
    if (filters?.stage) params = params.set('stage', filters.stage);
    if (filters?.location) params = params.set('location', filters.location);
    return this.http.get<ApiResponse<CustomerStartupIdea[]>>(`${this.apiUrl}/customer/ideas`, { params });
  }

  getCustomerIdeaDetail(id: number): Observable<ApiResponse<CustomerStartupIdea>> {
    return this.http.get<ApiResponse<CustomerStartupIdea>>(`${this.apiUrl}/customer/ideas/${id}`);
  }

  // Admin
  getAdminIdeas(status = 'ALL'): Observable<ApiResponse<StartupIdea[]>> {
    const params = new HttpParams().set('status', status);
    return this.http.get<ApiResponse<StartupIdea[]>>(`${this.apiUrl}/admin/ideas`, { params });
  }

  getAdminIdeaDetail(id: number): Observable<ApiResponse<StartupIdea>> {
    return this.http.get<ApiResponse<StartupIdea>>(`${this.apiUrl}/admin/ideas/${id}`);
  }

  reviewIdea(id: number, decision: 'APPROVED' | 'REJECTED', feedback?: string): Observable<ApiResponse<StartupIdea>> {
    return this.http.put<ApiResponse<StartupIdea>>(`${this.apiUrl}/admin/ideas/${id}/review`, {
      decision,
      feedback: feedback || ''
    });
  }
}
