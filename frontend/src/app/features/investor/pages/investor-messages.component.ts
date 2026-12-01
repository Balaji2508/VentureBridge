import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

@Component({
  selector: 'app-investor-messages',
  standalone: true,
  imports: [CommonModule, FormsModule, IstDatePipe],
  template: `
    <div class="investor-messages-page">
      <div class="d-flex flex-column flex-md-row justify-content-between align-items-md-center mb-4 pb-3 border-bottom">
        <div>
          <h3 class="fw-bold text-navy mb-1">Founder Communications & Deal Chat</h3>
          <p class="text-slate small mb-0">Direct encrypted communications with startup founders and syndicate partners</p>
        </div>
      </div>

      <div class="card border-0 shadow-sm rounded-4 bg-white overflow-hidden" style="min-height: 520px;">
        <div class="row g-0 h-100">

          <!-- Threads List -->
          <div class="col-md-4 border-end p-3">
            <h6 class="fw-bold text-navy mb-3">Active Conversations</h6>
            @if (conversations().length === 0) {
              <p class="text-slate small">No active chats yet. Reach out to founders from the Explore page.</p>
            } @else {
              <div class="d-flex flex-column gap-2">
                @for (c of conversations(); track c.partnerId) {
                  <div
                    class="p-3 rounded-3 cursor-pointer transition-all border"
                    [class.active-thread]="activePartnerId === c.partnerId"
                    (click)="selectThread(c.partnerId, c.partnerName)">
                    <div class="fw-bold text-navy small">{{ c.partnerName }}</div>
                    <p class="text-slate small mb-0 text-truncate">{{ c.lastMessage }}</p>
                  </div>
                }
              </div>
            }
          </div>

          <!-- Active Message Pane -->
          <div class="col-md-8 d-flex flex-column p-4 justify-content-between">
            @if (!activePartnerId) {
              <div class="text-center py-5 my-auto text-muted">
                <div class="fs-1 text-gold mb-2">💬</div>
                <h5>Select a conversation thread to view deal discussion</h5>
              </div>
            } @else {
              <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
                <div class="fw-bold text-navy">{{ activePartnerName }}</div>
                <span class="badge bg-light text-navy border small">Encrypted Direct Chat</span>
              </div>

              <!-- Message History -->
              <div class="message-feed flex-grow-1 overflow-y-auto mb-3 pe-2" style="max-height: 340px;">
                @for (msg of messages(); track msg.id) {
                  <div class="mb-3 d-flex" [class.justify-content-end]="msg.senderId === authService.currentUser()?.id">
                    <div
                      class="p-3 rounded-4"
                      [style.max-width]="'75%'"
                      [style.background-color]="msg.senderId === authService.currentUser()?.id ? 'var(--color-navy)' : 'var(--color-bg-secondary)'"
                      [style.color]="msg.senderId === authService.currentUser()?.id ? '#ffffff' : 'var(--color-text-navy)'">
                      <div class="small">{{ msg.content }}</div>
                      <div class="text-end" style="font-size: 0.68rem; opacity: 0.7;">{{ msg.createdAt | istDate:'time' }}</div>
                    </div>
                  </div>
                }
              </div>

              <!-- Message Input -->
              <div class="d-flex gap-2 border-top pt-3">
                <input
                  type="text"
                  class="form-control rounded-pill px-3"
                  placeholder="Type an investment query or message..."
                  [(ngModel)]="newMessageText"
                  (keyup.enter)="sendMessage()" />
                <button class="btn btn-gold rounded-pill px-4" (click)="sendMessage()" [disabled]="!newMessageText.trim()">
                  Send
                </button>
              </div>
            }
          </div>

        </div>
      </div>
    </div>
  `,
  styles: [`
    .cursor-pointer { cursor: pointer; }
    .active-thread {
      background: rgba(16, 185, 129, 0.1) !important;
      border-color: #10B981 !important;
    }
  `]
})
export class InvestorMessagesComponent implements OnInit {
  private http = inject(HttpClient);
  authService = inject(AuthService);

  conversations = signal<any[]>([]);
  messages = signal<any[]>([]);
  activePartnerId: number | null = null;
  activePartnerName: string = '';
  newMessageText = '';

  ngOnInit(): void {
    this.loadConversations();
  }

  loadConversations(): void {
    this.http.get<any>(`${environment.apiUrl}/messages/conversations`).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.conversations.set(res.data);
          if (res.data.length > 0 && !this.activePartnerId) {
            this.selectThread(res.data[0].partnerId, res.data[0].partnerName);
          }
        }
      }
    });
  }

  selectThread(partnerId: number, partnerName: string): void {
    this.activePartnerId = partnerId;
    this.activePartnerName = partnerName;
    this.http.get<any>(`${environment.apiUrl}/messages/conversations/${partnerId}`).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.messages.set(res.data);
        }
      }
    });
  }

  sendMessage(): void {
    if (!this.activePartnerId || !this.newMessageText.trim()) return;

    this.http.post<any>(`${environment.apiUrl}/messages/send`, {
      recipientId: this.activePartnerId,
      content: this.newMessageText
    }).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.messages.update(list => [...list, res.data]);
          this.newMessageText = '';
        }
      }
    });
  }
}
