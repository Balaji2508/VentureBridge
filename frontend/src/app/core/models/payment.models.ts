export interface SubscriptionPlan {
  id: number;
  name: string;
  code: string;
  description: string;
  priceInr: number;
  priceMonthly?: number;
  priceAnnual?: number;
  billingCycle?: 'MONTHLY' | 'ANNUAL';
  features: string[];
  maxStartups: number;
  maxProductsPerStartup?: number;
  maxAppointmentsPerMonth?: number;
  directInvestorMessaging?: boolean;
  featuredListing?: boolean;
  isActive: boolean;
}

export interface SubscriptionRecord {
  id: number;
  plan: SubscriptionPlan;
  startupId?: number | null;
  startupName?: string | null;
  billingCycle: 'MONTHLY' | 'ANNUAL';
  startDate: string;
  endDate: string;
  status: 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | string;
  autoRenew: boolean;
  createdAt?: string;
}

export interface SubscriptionOverview {
  subscription: SubscriptionRecord | null;
  effectiveStatus: 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | 'NONE' | string;
  hasActiveSubscription: boolean;
  hasPendingPayment: boolean;
  pendingPlanName?: string | null;
  pendingPlanCode?: string | null;
  pendingOrderId?: string | null;
  pendingAmountInr?: number | null;
}

export interface RazorpayOrderResponse {
  orderId: string;
  amount: number; // in paise
  amountInPaise?: number;
  currency: string;
  keyId: string;
  planName: string;
  subscriptionPlanId: number;
  startupId?: number | null;
  startupName?: string | null;
  billingCycle?: string;
  baseAmount: number;
  taxAmount?: number;
  totalAmount?: number;
  gstAmount?: number;
  transactionReference?: string;
  gstin?: string;
}

export interface PaymentVerifyRequest {
  razorpayOrderId: string;
  razorpayPaymentId: string;
  razorpaySignature: string;
  subscriptionPlanId: number;
  startupId?: number | null;
  planCode?: string;
  billingCycle?: string;
}

export interface PaymentReceipt {
  id?: number;
  transactionId: string;
  invoiceNumber?: string;
  hasInvoice?: boolean;
  date: string;
  planName: string;
  planCode?: string;
  startupId?: number | null;
  startupName?: string | null;
  billingCycle?: string;
  customerName?: string;
  customerEmail?: string;
  userName?: string;
  userEmail?: string;
  razorpayOrderId?: string;
  razorpayPaymentId?: string;
  amountInr: number;
  baseAmountInr: number;
  gstAmountInr: number; // 18% GST
  gstNumber: string;
  currency: string;
  status: string;
}
