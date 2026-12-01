import { Injectable, OnDestroy, effect, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { environment } from '../../../environments/environment';
import { ConversationSummary, ChatMessage, SendMessageRequest } from '../models/message.models';
import { AuthService } from './auth.service';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class MessageService implements OnDestroy {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private apiUrl = `${environment.apiUrl}/messages`;

  private stompClient: Client | null = null;
  private incomingMessageSubject = new Subject<ChatMessage>();
  readonly incomingMessages$ = this.incomingMessageSubject.asObservable();

  constructor() {
    effect(() => {
      const user = this.authService.currentUser();
      if (user?.id) {
        this.connectWebSocket(user.id);
      } else {
        this.disconnectWebSocket();
      }
    });
  }

  getConversations(): Observable<ApiResponse<ConversationSummary[]>> {
    return this.http.get<ApiResponse<ConversationSummary[]>>(`${this.apiUrl}/conversations`);
  }

  getConversation(partnerId: number): Observable<ApiResponse<ChatMessage[]>> {
    return this.http.get<ApiResponse<ChatMessage[]>>(`${this.apiUrl}/conversations/${partnerId}`);
  }

  sendMessage(request: SendMessageRequest): Observable<ApiResponse<ChatMessage>> {
    return this.http.post<ApiResponse<ChatMessage>>(`${this.apiUrl}/send`, request);
  }

  markAsRead(partnerId: number): Observable<ApiResponse<void>> {
    return this.http.put<ApiResponse<void>>(`${this.apiUrl}/conversations/${partnerId}/read`, {});
  }

  private connectWebSocket(userId: number): void {
    if (this.stompClient?.active) return;
    try {
      this.stompClient = new Client({
        webSocketFactory: () => new SockJS(environment.wsUrl) as unknown as WebSocket,
        reconnectDelay: 10000,
        debug: () => {},
        onConnect: () => {
          this.stompClient?.subscribe(`/topic/messages/${userId}`, (frame) => {
            try {
              const msg: ChatMessage = JSON.parse(frame.body);
              this.incomingMessageSubject.next(msg);
            } catch {
              // Ignore malformed message frames
            }
          });
        }
      });
      this.stompClient.activate();
    } catch {
      // Fallback polling remains active in consuming components
    }
  }

  private disconnectWebSocket(): void {
    if (this.stompClient?.active) {
      this.stompClient.deactivate();
      this.stompClient = null;
    }
  }

  ngOnDestroy(): void {
    this.disconnectWebSocket();
  }
}
