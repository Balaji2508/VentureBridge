export type PitchRequestStatus = 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'COMPLETED' | 'REVOKED';

export interface PitchRequest {
  id: number;
  investorId: number;
  investorName: string;
  investorEmail: string;
  investorFirm?: string;
  investorBio?: string;
  investorLocation?: string;
  startupId: number;
  startupName: string;
  founderId: number;
  founderName: string;
  founderEmail?: string;
  status: PitchRequestStatus;
  investmentRange?: string;
  notes?: string;
  preferredDate?: string;
  durationMinutes?: number;
  meetingType?: string;
  meetingLink?: string;
  responseNotes?: string;
  accessGrantedAt?: string;
  accessRevokedAt?: string;
  revocationReason?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface PitchRequestCreate {
  startupId: number;
  preferredDate?: string;
  scheduledTime?: string;
  durationMinutes?: number;
  investmentRange?: string;
  notes?: string;
  meetingType?: string;
}

export interface PitchRequestUpdateStatus {
  status: PitchRequestStatus;
  meetingLink?: string;
  responseNotes?: string;
}
