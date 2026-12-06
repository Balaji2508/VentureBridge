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
  userId?: number;
  userName?: string;
  userEmail?: string;
  plan: SubscriptionPlan;
  startupId?: number | null;
  startupName?: string | null;
  billingCycle: 'MONTHLY' | 'ANNUAL';
  startDate: string;
  endDate: string;
  status: 'PENDING_PAYMENT' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | string;
  autoRenew: boolean;
  requestReference?: string | null;
  customerName?: string | null;
  customerEmail?: string | null;
  customerPhone?: string | null;
  gstin?: string | null;
  requestedAt?: string | null;
  createdAt?: string;
}

export interface SubscriptionOverview {
  subscription: SubscriptionRecord | null;
  effectiveStatus: 'ACTIVE' | 'PENDING_PAYMENT' | 'EXPIRED' | 'CANCELLED' | 'NONE' | string;
  hasActiveSubscription: boolean;
  hasPendingPayment: boolean;
  pendingSubscriptionId?: number | null;
  pendingPlanName?: string | null;
  pendingPlanCode?: string | null;
  pendingOrderId?: string | null;
  pendingTransactionReference?: string | null;
  pendingAmountInr?: number | null;
}

export interface SubscriptionRequestPayload {
  planCode: string;
  planId: number;
  startupId?: number | null;
  billingCycle: 'MONTHLY' | 'ANNUAL';
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  gstin?: string;
  notes?: string;
}

export interface SubscriptionRequestConfirmation {
  requestReference: string;
  transactionReference: string;
  subscriptionId: number;
  paymentTransactionId: number;
  planName: string;
  planCode: string;
  billingCycle: 'MONTHLY' | 'ANNUAL';
  durationLabel: string;
  baseAmount: number;
  gstPercentage: number;
  gstAmount: number;
  totalAmount: number;
  currency: string;
  paymentStatus: 'PENDING' | 'PAID' | 'FAILED' | 'REFUNDED' | string;
  subscriptionStatus: 'PENDING_PAYMENT' | 'ACTIVE' | 'EXPIRED' | 'CANCELLED' | string;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  startupId?: number | null;
  startupName?: string | null;
  gstin?: string | null;
  requestedAt: string;
  message: string;
}

export interface PaymentReceipt {
  id?: number;
  userId?: number;
  subscriptionId?: number | null;
  subscriptionStatus?: string | null;
  requestReference?: string | null;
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
  paymentMethod?: string | null;
  paymentReferenceExternal?: string | null;
  paymentNotes?: string | null;
  verifiedByUserId?: number | null;
  verifiedByName?: string | null;
  verifiedAt?: string | null;
  amountInr: number;
  baseAmountInr: number;
  gstAmountInr: number; // 18% GST
  gstNumber: string;
  currency: string;
  status: 'PENDING' | 'PAID' | 'SUCCESS' | 'FAILED' | 'REFUNDED' | string;
}

export interface PaymentAuditLogRecord {
  id: number;
  paymentTransactionId: number;
  subscriptionId?: number | null;
  action: string;
  actorUserId?: number | null;
  actorName?: string | null;
  details?: string | null;
  createdAt: string;
}
