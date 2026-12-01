export type VerificationStatus =
  | 'NOT_SUBMITTED'
  | 'PENDING'
  | 'PENDING_REVIEW'
  | 'UNDER_REVIEW'
  | 'VERIFIED'
  | 'REJECTED'
  | 'RESUBMISSION_REQUIRED'
  | 'ACTION_REQUIRED';

export interface StartupDocument {
  id?: number;
  startupId?: number;
  title: string;
  description?: string;
  documentType: string;
  filePath: string;
  originalFilename?: string;
  contentType?: string;
  fileSize?: number;
  versionNumber?: number;
  isActive?: boolean;
  isPrivate?: boolean;
  archivedAt?: string;
  status?: string;
  rejectionReason?: string;
  uploadedByUserId?: number;
  storageProvider?: string;
  storageBucket?: string;
  sha256Checksum?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface PitchDeckAuditLog {
  id: number;
  documentId?: number;
  startupId: number;
  actorUserId?: number;
  actorName: string;
  actorEmail?: string;
  actorRole: string;
  action: string;
  outcome: string;
  details?: string;
  createdAt: string;
}

export interface Startup {
  id: number;
  founderId: number;
  founderName: string;
  founderEmail: string;
  categoryId?: number;
  categoryName?: string;
  name: string;
  slug: string;
  logoUrl?: string;
  bannerUrl?: string;
  shortDescription: string;
  fullDescription?: string;
  industry: string;
  website?: string;
  foundingYear?: number;
  headquarters?: string;
  state?: string;
  city?: string;
  pincode?: string;
  teamSize?: number;
  businessModel?: string;
  targetMarket?: string;
  // Statutory Verification Fields
  entityType?: string;
  cinLlpin?: string;
  companyPan?: string;
  incorporationDate?: string;
  registeredAddress?: string;
  dpiitRecognitionNumber?: string;
  dpiitCertificateUrl?: string;
  incorporationCertificateUrl?: string;
  panCertificateUrl?: string;
  documents?: StartupDocument[];
  verificationStatus: VerificationStatus;
  rejectionReason?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  fundingStage?: string;
  fundingAmountRequired?: number;
  currentTraction?: string;
  valuation?: number;
  isVerified: boolean;
  isFeatured: boolean;
  isPublished: boolean;
  status?: 'ACTIVE' | 'INACTIVE' | 'DELETED' | string;
  deactivatedAt?: string;
  deletedAt?: string;
  matchesInterests?: boolean;
  relevanceScore?: number;
  matchReasons?: string[];
  createdAt: string;
  updatedAt?: string;
}

export interface StartupCreateRequest {
  categoryId?: number;
  name: string;
  shortDescription: string;
  fullDescription?: string;
  industry: string;
  website?: string;
  foundingYear?: number;
  headquarters?: string;
  state?: string;
  city?: string;
  pincode?: string;
  teamSize?: number;
  businessModel?: string;
  targetMarket?: string;
  entityType?: string;
  cinLlpin?: string;
  companyPan?: string;
  incorporationDate?: string;
  registeredAddress?: string;
  dpiitRecognitionNumber?: string;
  dpiitCertificateUrl?: string;
  incorporationCertificateUrl?: string;
  fundingStage?: string;
  fundingAmountRequired?: number;
  currentTraction?: string;
  valuation?: number;
}

export interface VerificationSubmitRequest {
  entityType: string;
  cinLlpin?: string;
  companyPan: string;
  incorporationDate?: string;
  registeredAddress: string;
  dpiitRecognitionNumber?: string;
  dpiitCertificateUrl?: string;
  incorporationCertificateUrl?: string;
  panCertificateUrl?: string;
}

export interface VerificationReviewRequest {
  status: 'VERIFIED' | 'REJECTED' | 'RESUBMISSION_REQUIRED' | 'UNDER_REVIEW';
  notes?: string;
}

export interface StartupVerificationHistory {
  id: number;
  startupId: number;
  status: VerificationStatus;
  notes?: string;
  reviewedBy?: string;
  createdAt: string;
}
