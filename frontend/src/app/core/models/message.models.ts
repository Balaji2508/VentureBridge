export interface ConversationSummary {
  partnerId: number;
  partnerName: string;
  partnerEmail: string;
  partnerRole: string;
  partnerStartupName?: string;
  partnerLogoUrl?: string;
  lastMessage: string;
  lastMessageTime: string;
  unreadCount: number;
}

export interface ChatMessage {
  id: number;
  senderId: number;
  senderName: string;
  recipientId: number;
  recipientName: string;
  content: string;
  isRead: boolean;
  messageType?: string;
  createdAt: string;
}

export interface SendMessageRequest {
  recipientId: number;
  content: string;
  messageType?: string;
}
