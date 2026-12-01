export interface ProcurementQuerySubmitRequest {
  subject: string;
  category?: string;
  startupId?: number;
  productId?: number;
  description: string;
  quantity?: number;
  budgetInr?: number;
  timeline?: string;
  contactEmail?: string;
  contactPhone?: string;
  attachmentUrl?: string;
}

export interface ProcurementQueryItem {
  id: number;
  referenceId: string;
  customerId: number;
  customerName: string;
  customerEmail: string;
  customerPhone?: string;
  startupId?: number;
  startupName?: string;
  productId?: number;
  productName?: string;
  subject: string;
  category: string;
  description: string;
  quantity?: number;
  budgetInr?: number;
  timeline?: string;
  contactEmail?: string;
  contactPhone?: string;
  attachmentUrl?: string;
  status: string; // SUBMITTED, UNDER_REVIEW, NEEDS_INFORMATION, IN_PROGRESS, RESOLVED, REJECTED, CLOSED
  adminNotes?: string;
  adminResponse?: string;
  assignedAdminId?: number;
  assignedAdminName?: string;
  createdAt: string;
  updatedAt: string;
}

export interface ProcurementStatusUpdateRequest {
  status?: string;
  adminNotes?: string;
  adminResponse?: string;
}
