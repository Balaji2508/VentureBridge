import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PitchRequest, PitchRequestCreate, PitchRequestUpdateStatus } from '../models/pitch-request.models';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class PitchRequestService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  createPitchRequest(request: PitchRequestCreate): Observable<ApiResponse<PitchRequest>> {
    return this.http.post<ApiResponse<PitchRequest>>(`${this.apiUrl}/pitch-requests`, request);
  }

  getFounderPitchRequests(): Observable<ApiResponse<PitchRequest[]>> {
    return this.http.get<ApiResponse<PitchRequest[]>>(`${this.apiUrl}/founder/pitch-requests`);
  }

  getInvestorPitchRequests(): Observable<ApiResponse<PitchRequest[]>> {
    return this.http.get<ApiResponse<PitchRequest[]>>(`${this.apiUrl}/investor/pitch-requests`);
  }

  updateStatus(id: number, request: PitchRequestUpdateStatus): Observable<ApiResponse<PitchRequest>> {
    return this.http.put<ApiResponse<PitchRequest>>(`${this.apiUrl}/pitch-requests/${id}/status`, request);
  }

  acceptRequest(id: number, meetingLink?: string): Observable<ApiResponse<PitchRequest>> {
    return this.http.post<ApiResponse<PitchRequest>>(`${this.apiUrl}/founder/pitch-requests/${id}/accept`, null, {
      params: meetingLink ? { meetingLink } : {}
    });
  }

  rejectRequest(id: number, reason?: string): Observable<ApiResponse<PitchRequest>> {
    return this.http.post<ApiResponse<PitchRequest>>(`${this.apiUrl}/founder/pitch-requests/${id}/reject`, null, {
      params: reason ? { reason } : {}
    });
  }

  revokeRequest(id: number, reason?: string): Observable<ApiResponse<PitchRequest>> {
    return this.http.post<ApiResponse<PitchRequest>>(`${this.apiUrl}/founder/pitch-requests/${id}/revoke`, null, {
      params: reason ? { reason } : {}
    });
  }
}
