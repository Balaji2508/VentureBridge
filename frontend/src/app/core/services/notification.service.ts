import { Injectable, inject, signal, effect, OnDestroy } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Client } from '@stomp/stompjs';
import SockJS from 'sockjs-client';
import { environment } from '../../../environments/environment';
import { AppNotification } from '../models/notification.models';
import { AuthService } from './auth.service';

interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService implements OnDestroy {
  private http = inject(HttpClient);
  private authService = inject(AuthService);
  private apiUrl = `${environment.apiUrl}/notifications`;

  notifications = signal<AppNotification[]>([]);
  unreadCount = signal<number>(0);
  private stompClient: Client | null = null;

  constructor() {
    // Whenever auth state changes, connect or disconnect WebSocket
    effect(() => {
      const user = this.authService.currentUser();
      if (user) {
        this.fetchNotifications();
        this.fetchUnreadCount();
        this.initWebSocket(user.id);
      } else {
        this.disconnectWebSocket();
        this.notifications.set([]);
        this.unreadCount.set(0);
      }
    });
  }

  fetchNotifications(): void {
    if (!this.authService.isAuthenticated()) return;
    this.http.get<ApiResponse<AppNotification[]>>(this.apiUrl).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.notifications.set(res.data);
          const unread = res.data.filter(n => !n.isRead).length;
          this.unreadCount.set(unread);
        }
      },
      error: (err) => console.error('Failed to load notifications', err)
    });
  }

  fetchUnreadCount(): void {
    if (!this.authService.isAuthenticated()) return;
    this.http.get<ApiResponse<number>>(`${this.apiUrl}/unread-count`).subscribe({
      next: (res) => {
        if (res.success && typeof res.data === 'number') {
          this.unreadCount.set(res.data);
        }
      },
      error: (err) => console.error('Failed to load unread count', err)
    });
  }

  markAsRead(id: number): void {
    this.http.put<ApiResponse<void>>(`${this.apiUrl}/${id}/read`, {}).subscribe({
      next: () => {
        this.notifications.update(list =>
          list.map(n => (n.id === id ? { ...n, isRead: true } : n))
        );
        this.unreadCount.update(c => Math.max(0, c - 1));
      }
    });
  }

  markAllAsRead(): void {
    this.http.put<ApiResponse<void>>(`${this.apiUrl}/mark-all-read`, {}).subscribe({
      next: () => {
        this.notifications.update(list =>
          list.map(n => ({ ...n, isRead: true }))
        );
        this.unreadCount.set(0);
      }
    });
  }

  deleteNotification(id: number): void {
    this.http.delete<ApiResponse<void>>(`${this.apiUrl}/${id}`).subscribe({
      next: () => {
        const item = this.notifications().find(n => n.id === id);
        this.notifications.update(list => list.filter(n => n.id !== id));
        if (item && !item.isRead) {
          this.unreadCount.update(c => Math.max(0, c - 1));
        }
      }
    });
  }

  private initWebSocket(userId: number): void {
    try {
      this.stompClient = new Client({
        webSocketFactory: () => new SockJS(environment.wsUrl) as any,
        reconnectDelay: 10000,
        debug: () => {},
        onConnect: () => {
          this.stompClient?.subscribe(`/topic/notifications/${userId}`, (message) => {
            try {
              const newNotification: AppNotification = JSON.parse(message.body);
              this.notifications.update(list => [newNotification, ...list]);
              this.unreadCount.update(c => c + 1);
            } catch (err) {
              console.error('Error parsing notification socket message', err);
            }
          });
        },
        onStompError: (frame) => {
          console.warn('STOMP broker error:', frame.headers['message']);
        }
      });

      this.stompClient.activate();
    } catch (e) {
      console.warn('WebSocket connection skipped:', e);
    }
  }

  private disconnectWebSocket(): void {
    if (this.stompClient && this.stompClient.active) {
      this.stompClient.deactivate();
      this.stompClient = null;
    }
  }

  ngOnDestroy(): void {
    this.disconnectWebSocket();
  }
}
