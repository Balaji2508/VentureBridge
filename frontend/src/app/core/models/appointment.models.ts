export type AppointmentStatus = 'REQUESTED' | 'CONFIRMED' | 'PENDING' | 'ACCEPTED' | 'RESCHEDULED' | 'RESCHEDULE_REQUESTED' | 'REJECTED' | 'COMPLETED' | 'CANCELLED';
export type AppointmentType = 'PITCH_MEETING' | 'PRODUCT_DEMO' | 'PARTNERSHIP_DISCUSSION' | 'MENTORSHIP' | 'DUE_DILIGENCE';

export interface Appointment {
  id: number;
  hostUserId?: number;
  hostName?: string;
  hostEmail?: string;
  hostRole?: string;
  attendeeUserId?: number;
  attendeeName?: string;
  attendeeEmail?: string;
  attendeeRole?: string;
  requesterId?: number;
  requesterName?: string;
  requesterEmail?: string;
  requesterRole?: string;
  recipientId: number;
  recipientName: string;
  recipientEmail?: string;
  startupId?: number;
  startupName?: string;
  productId?: number;
  productName?: string;
  title?: string;
  scheduledTime?: string;
  startTime?: string;
  endTime?: string;
  durationMinutes: number;
  meetingType?: string;
  appointmentType?: string;
  status: AppointmentStatus;
  meetingLink?: string;
  notes?: string;
  createdAt: string;
  updatedAt?: string;
}

export interface AppointmentCreateRequest {
  hostUserId?: number;
  recipientId?: number;
  startupId?: number;
  productId?: number;
  title?: string;
  scheduledTime?: string;
  startTime?: string;
  endTime?: string;
  durationMinutes?: number;
  meetingType?: string;
  appointmentType?: string;
  notes?: string;
}
