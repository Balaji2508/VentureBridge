import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  SubscriptionPlan,
  SubscriptionRecord,
  SubscriptionOverview,
  RazorpayOrderResponse,
  PaymentVerifyRequest,
  PaymentReceipt
} from '../models/payment.models';
import { AuthService } from './auth.service';

declare var Razorpay: any;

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
  private authService = inject(AuthService);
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

  activateFreePlan(planCode: string, billingCycle: 'MONTHLY' | 'ANNUAL' = 'MONTHLY', startupId?: number | null): Observable<ApiResponse<SubscriptionRecord>> {
    return this.http.post<ApiResponse<SubscriptionRecord>>(`${this.apiUrl}/founder/subscriptions/activate-free`, {
      planCode,
      billingCycle,
      startupId
    });
  }

  createOrder(
    planId: number,
    billingCycle: 'MONTHLY' | 'ANNUAL' = 'MONTHLY',
    planCode?: string,
    startupId?: number | null
  ): Observable<ApiResponse<RazorpayOrderResponse>> {
    return this.http.post<ApiResponse<RazorpayOrderResponse>>(`${this.apiUrl}/payments/create-order`, {
      planId,
      planCode,
      billingCycle,
      startupId
    });
  }

  verifyPayment(request: PaymentVerifyRequest): Observable<ApiResponse<PaymentReceipt>> {
    return this.http.post<ApiResponse<PaymentReceipt>>(`${this.apiUrl}/payments/verify`, request);
  }

  markPaymentFailed(orderId: string): Observable<ApiResponse<PaymentReceipt>> {
    return this.http.post<ApiResponse<PaymentReceipt>>(`${this.apiUrl}/payments/fail`, null, {
      params: { orderId }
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

  // Opens actual Razorpay Checkout modal (Supports Razorpay Test & Live keys; no simulation)
  openCheckout(
    orderData: RazorpayOrderResponse,
    onSuccess: (verifyReq: PaymentVerifyRequest) => void,
    onDismiss?: () => void,
    onFailed?: (reason: string) => void
  ): void {
    const user = this.authService.currentUser();
    const key = orderData.keyId || environment.razorpayKey || '';
    if (!key) {
      if (onFailed) onFailed('Razorpay gateway key is not configured on the server.');
      return;
    }

    const options = {
      key,
      amount: orderData.amount, // in paise
      currency: orderData.currency || 'INR',
      name: 'VentureBridge India',
      description: `Subscription: ${orderData.planName} (Incl. 18% GST)`,
      image: '/favicon.svg',
      order_id: orderData.orderId,
      prefill: {
        name: user?.fullName || '',
        email: user?.email || '',
        contact: user?.phoneNumber || '+91'
      },
      theme: {
        color: '#C58A28'
      },
      handler: (response: any) => {
        const verifyReq: PaymentVerifyRequest = {
          razorpayOrderId: response.razorpay_order_id,
          razorpayPaymentId: response.razorpay_payment_id,
          razorpaySignature: response.razorpay_signature,
          subscriptionPlanId: orderData.subscriptionPlanId,
          startupId: orderData.startupId,
          billingCycle: orderData.billingCycle
        };
        onSuccess(verifyReq);
      },
      modal: {
        ondismiss: () => {
          if (onDismiss) onDismiss();
        }
      }
    };

    if (typeof Razorpay !== 'undefined') {
      const rzp = new Razorpay(options);
      if (typeof rzp.on === 'function') {
        rzp.on('payment.failed', (resp: any) => {
          const msg = resp?.error?.description || resp?.error?.reason || 'Payment declined or failed at Razorpay gateway.';
          if (onFailed) onFailed(msg);
        });
      }
      rzp.open();
    } else {
      console.error('Razorpay SDK not loaded in browser.');
      if (onFailed) onFailed('Razorpay Checkout SDK could not be loaded in your browser.');
    }
  }
}
