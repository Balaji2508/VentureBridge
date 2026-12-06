import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Startup,
  StartupCreateRequest,
  StartupDocument,
  VerificationSubmitRequest,
  VerificationReviewRequest,
  StartupVerificationHistory
} from '../models/startup.models';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
  last: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class StartupService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  // Public Discovery
  getPublicStartups(industry?: string, stage?: string, city?: string, page = 0, size = 12): Observable<ApiResponse<PagedResponse<Startup>>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (industry) params = params.set('industry', industry);
    if (stage) params = params.set('stage', stage);
    if (city) params = params.set('city', city);

    return this.http.get<ApiResponse<PagedResponse<Startup>>>(`${this.apiUrl}/startups/public`, { params });
  }

  getFeaturedStartups(): Observable<ApiResponse<Startup[]>> {
    return this.http.get<ApiResponse<Startup[]>>(`${this.apiUrl}/startups/public/featured`);
  }

  getStartupBySlug(slug: string): Observable<ApiResponse<Startup>> {
    return this.http.get<ApiResponse<Startup>>(`${this.apiUrl}/startups/public/${slug}`);
  }

  getInvestorExploreStartups(industry?: string, stage?: string, city?: string, page = 0, size = 100): Observable<ApiResponse<PagedResponse<Startup>>> {
    let params = new HttpParams()
      .set('page', page.toString())
      .set('size', size.toString());

    if (industry) params = params.set('industry', industry);
    if (stage) params = params.set('stage', stage);
    if (city) params = params.set('city', city);

    return this.http.get<ApiResponse<PagedResponse<Startup>>>(`${this.apiUrl}/investor/explore-startups`, { params });
  }

  // Founder Startup Management
  getMyStartups(): Observable<ApiResponse<Startup[]>> {
    return this.http.get<ApiResponse<Startup[]>>(`${this.apiUrl}/founder/startups`);
  }

  createStartup(request: StartupCreateRequest): Observable<ApiResponse<Startup>> {
    return this.http.post<ApiResponse<Startup>>(`${this.apiUrl}/founder/startups`, request);
  }

  updateStartup(id: number, request: StartupCreateRequest): Observable<ApiResponse<Startup>> {
    return this.http.put<ApiResponse<Startup>>(`${this.apiUrl}/founder/startups/${id}`, request);
  }

  deleteStartup(id: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/founder/startups/${id}`);
  }

  deactivateStartup(id: number): Observable<ApiResponse<Startup>> {
    return this.http.put<ApiResponse<Startup>>(`${this.apiUrl}/founder/startups/${id}/deactivate`, {});
  }

  reactivateStartup(id: number): Observable<ApiResponse<Startup>> {
    return this.http.put<ApiResponse<Startup>>(`${this.apiUrl}/founder/startups/${id}/reactivate`, {});
  }

  // Statutory Verification (India-first)
  submitVerification(id: number, request: VerificationSubmitRequest): Observable<ApiResponse<Startup>> {
    return this.http.post<ApiResponse<Startup>>(`${this.apiUrl}/founder/startups/${id}/verify`, request);
  }

  getVerificationHistory(id: number): Observable<ApiResponse<StartupVerificationHistory[]>> {
    return this.http.get<ApiResponse<StartupVerificationHistory[]>>(`${this.apiUrl}/founder/startups/${id}/verification-history`);
  }

  // Admin Verification & Governance
  getAdminVerifications(status: string = 'ALL'): Observable<ApiResponse<Startup[]>> {
    const params = new HttpParams().set('status', status);
    return this.http.get<ApiResponse<Startup[]>>(`${this.apiUrl}/admin/verifications`, { params });
  }

  reviewVerification(id: number, request: VerificationReviewRequest): Observable<ApiResponse<Startup>> {
    return this.http.put<ApiResponse<Startup>>(`${this.apiUrl}/admin/verifications/${id}/review`, request);
  }

  // Investor Watchlist
  saveStartup(startupId: number): Observable<ApiResponse<void>> {
    return this.http.post<ApiResponse<void>>(`${this.apiUrl}/investor/saved-startups/${startupId}`, {});
  }

  unsaveStartup(startupId: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/investor/saved-startups/${startupId}`);
  }

  // Documents & File Uploads
  uploadDocumentFile(file: File): Observable<ApiResponse<{ fileUrl: string; fileName: string; fileType: string; fileSize: number }>> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<ApiResponse<{ fileUrl: string; fileName: string; fileType: string; fileSize: number }>>(`${environment.apiUrl}/files/upload`, formData);
  }

  getStartupDocuments(id: number): Observable<ApiResponse<StartupDocument[]>> {
    return this.http.get<ApiResponse<StartupDocument[]>>(`${this.apiUrl}/founder/startups/${id}/documents`);
  }

  addStartupDocument(id: number, doc: { title: string; documentType: string; filePath: string; fileSize?: number; isPrivate?: boolean }): Observable<ApiResponse<StartupDocument>> {
    return this.http.post<ApiResponse<StartupDocument>>(`${this.apiUrl}/founder/startups/${id}/documents`, doc);
  }

  deleteStartupDocument(id: number, docId: number): Observable<ApiResponse<void>> {
    return this.http.delete<ApiResponse<void>>(`${this.apiUrl}/founder/startups/${id}/documents/${docId}`);
  }

  getAdminVerificationDocuments(id: number): Observable<ApiResponse<StartupDocument[]>> {
    return this.http.get<ApiResponse<StartupDocument[]>>(`${this.apiUrl}/admin/verifications/${id}/documents`);
  }

  getSavedStartups(): Observable<ApiResponse<Startup[]>> {
    return this.http.get<ApiResponse<Startup[]>>(`${this.apiUrl}/investor/saved-startups`);
  }
}
