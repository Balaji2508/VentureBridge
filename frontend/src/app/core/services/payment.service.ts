import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  SubscriptionPlan,
  SubscriptionRecord,
  SubscriptionOverview,
  SubscriptionRequestPayload,
  SubscriptionRequestConfirmation,
  PaymentReceipt
} from '../models/payment.models';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class PaymentService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  getPlans(): Observable<ApiResponse<SubscriptionPlan[]>> {
    return this.http.get<ApiResponse<SubscriptionPlan[]>>(`${this.apiUrl}/plans`);
  }

  getCurrentSubscription(startupId?: number | null): Observable<ApiResponse<SubscriptionRecord | null>> {
    const params: Record<string, string> = {};
    if (startupId) params['startupId'] = String(startupId);
    return this.http.get<ApiResponse<SubscriptionRecord | null>>(`${this.apiUrl}/founder/subscriptions/current`, { params });
  }

  getFounderSubscriptions(): Observable<ApiResponse<SubscriptionRecord[]>> {
    return this.http.get<ApiResponse<SubscriptionRecord[]>>(`${this.apiUrl}/founder/subscriptions/list`);
  }

  getSubscriptionOverview(startupId?: number | null): Observable<ApiResponse<SubscriptionOverview>> {
    const params: Record<string, string> = {};
    if (startupId) params['startupId'] = String(startupId);
    return this.http.get<ApiResponse<SubscriptionOverview>>(`${this.apiUrl}/founder/subscriptions/overview`, { params });
  }

  submitSubscriptionRequest(payload: SubscriptionRequestPayload): Observable<ApiResponse<SubscriptionRequestConfirmation>> {
    return this.http.post<ApiResponse<SubscriptionRequestConfirmation>>(
      `${this.apiUrl}/founder/subscriptions/request`,
      payload
    );
  }

  activateFreePlan(planCode: string, billingCycle: 'MONTHLY' | 'ANNUAL' = 'MONTHLY', startupId?: number | null): Observable<ApiResponse<SubscriptionRecord>> {
    return this.http.post<ApiResponse<SubscriptionRecord>>(`${this.apiUrl}/founder/subscriptions/activate-free`, {
      planCode,
      billingCycle,
      startupId
    });
  }

  getPaymentHistory(startupId?: number | null): Observable<ApiResponse<PaymentReceipt[]>> {
    const params: Record<string, string> = {};
    if (startupId) params['startupId'] = String(startupId);
    return this.http.get<ApiResponse<PaymentReceipt[]>>(`${this.apiUrl}/payments/history`, { params });
  }

  getReceipt(transactionId: number): Observable<ApiResponse<any>> {
    return this.http.get<ApiResponse<any>>(`${this.apiUrl}/payments/receipt/${transactionId}`);
  }
}
