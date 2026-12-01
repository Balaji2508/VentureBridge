export interface AppNotification {
  id: number;
  userId?: number;
  title: string;
  message: string;
  type?: string;
  notificationType?: string;
  actionUrl?: string;
  actionLink?: string;
  isRead: boolean;
  createdAt: string;
}
