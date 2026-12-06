import { Component, OnInit, OnDestroy, inject, signal, computed, ViewChild, ElementRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { MessageService } from '../../../core/services/message.service';
import { AuthService } from '../../../core/services/auth.service';
import { ConversationSummary, ChatMessage } from '../../../core/models/message.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';
import { Subscription, interval } from 'rxjs';

@Component({
  selector: 'app-customer-messages',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, IstDatePipe],
  template: `
    <div class="customer-messages-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Vendor Inbox</span>
          <h1 class="vb-page-title">Procurement Messages &amp; Vendor Chat</h1>
          <p class="vb-page-subtitle">Direct, accredited communication with startup founders and enterprise solution leads</p>
        </div>
        <div class="d-flex gap-2">
          <a routerLink="/customer/startups" class="btn btn-outline-navy btn-sm">
            Explore Startups
          </a>
          <a routerLink="/customer/products" class="btn btn-gold btn-sm">
            Discover Products
          </a>
        </div>
      </div>

      <!-- Main Chat Container -->
      <div class="vb-surface overflow-hidden" style="min-height: 600px; height: calc(100vh - 250px); max-height: 800px;">
        <div class="row g-0 h-100">

          <!-- LEFT PANEL: Conversations List -->
          <div
            class="col-12 col-md-5 col-lg-4 border-end d-flex flex-column h-100"
            [class.d-none]="activePartnerId() && isMobileView()">

            <!-- Search & Filter Bar -->
            <div class="p-3 border-bottom">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <h6 class="fw-semibold text-navy mb-0">Conversations</h6>
                @if (unreadTotal() > 0) {
                  <span class="badge bg-danger rounded-pill px-2 py-1 font-mono" style="font-size: 0.72rem;">
                    {{ unreadTotal() }} unread
                  </span>
                }
              </div>
              <div class="input-group input-group-sm">
                <span class="input-group-text bg-transparent border-end-0 text-muted px-3">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"></circle><line x1="21" y1="21" x2="16.65" y2="16.65"></line></svg>
                </span>
                <input
                  type="text"
                  class="form-control border-start-0 ps-0"
                  placeholder="Search founder or startup..."
                  [(ngModel)]="searchQuery" />
              </div>
            </div>

            <!-- Thread List -->
            <div class="flex-grow-1 overflow-y-auto p-2 d-flex flex-column gap-1">
              @if (isLoadingList()) {
                <div class="p-3">
                  @for (i of [1,2,3]; track i) {
                    <div class="vb-skeleton mb-2" style="height: 54px;"></div>
                  }
                </div>
              } @else if (filteredConversations().length === 0) {
                <div class="vb-empty-state my-auto border-0 px-3">
                  <div class="vb-empty-icon">
                    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                  </div>
                  <h6 class="fw-semibold text-navy mb-1">No conversations yet</h6>
                  <p class="text-slate small mb-3">Explore startups and contact a founder to start a vendor thread.</p>
                  <a routerLink="/customer/startups" class="btn btn-gold btn-sm">
                    Explore Startups
                  </a>
                </div>
              } @else {
                @for (c of filteredConversations(); track c.partnerId) {
                  <div
                    class="thread-card p-3 rounded-3 cursor-pointer transition-all border d-flex gap-3 align-items-start"
                    [class.active-thread]="activePartnerId() === c.partnerId"
                    [class.unread-thread]="c.unreadCount > 0"
                    (click)="selectThread(c.partnerId, c.partnerName, c.partnerStartupName, c.partnerLogoUrl)">

                    <!-- Avatar / Logo -->
                    <div class="position-relative flex-shrink-0">
                      <div class="vendor-avatar rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
                        [style.background]="getAvatarColor(c.partnerName)">
                        @if (c.partnerLogoUrl) {
                          <img [src]="c.partnerLogoUrl" alt="logo" class="w-100 h-100 rounded-circle object-fit-cover" />
                        } @else {
                          {{ getInitials(c.partnerName) }}
                        }
                      </div>
                      @if (c.unreadCount > 0) {
                        <span class="position-absolute top-0 start-100 translate-middle badge rounded-pill bg-danger border border-white" style="font-size: 0.65rem;">
                          {{ c.unreadCount }}
                        </span>
                      }
                    </div>

                    <!-- Meta -->
                    <div class="flex-grow-1 min-w-0">
                      <div class="d-flex justify-content-between align-items-baseline mb-1">
                        <h6 class="fw-bold text-navy mb-0 text-truncate" style="max-width: 140px;">
                          {{ c.partnerName }}
                        </h6>
                        <span class="text-slate" style="font-size: 0.7rem;">
                          {{ c.lastMessageTime | istDate:'time' }}
                        </span>
                      </div>
                      @if (c.partnerStartupName) {
                        <div class="small text-gold fw-medium text-truncate mb-1">
                          {{ c.partnerStartupName }}
                        </div>
                      }
                      <p class="small mb-0 text-truncate" [class.fw-semibold]="c.unreadCount > 0" [class.text-navy]="c.unreadCount > 0" [class.text-slate]="c.unreadCount === 0">
                        {{ c.lastMessage || 'Click to view messages' }}
                      </p>
                    </div>

                  </div>
                }
              }
            </div>

          </div>

          <!-- RIGHT PANEL: Active Chat Window -->
          <div
            class="col-12 col-md-7 col-lg-8 d-flex flex-column h-100 bg-subtle-surface"
            [class.d-none]="!activePartnerId() && isMobileView()">

            @if (!activePartnerId()) {
              <!-- Empty State: No Thread Selected -->
              <div class="vb-empty-state my-auto px-4 border-0">
                <div class="vb-empty-icon mb-3">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                </div>
                <h5 class="fw-semibold text-navy mb-2">Customer Procurement Communications</h5>
                <p class="text-slate small mb-4" style="max-width: 440px; margin: 0 auto;">
                  Select a vendor conversation from the left to start messaging, negotiate enterprise RFPs, or inquire about technical specifications.
                </p>
                <div class="d-inline-flex gap-2">
                  <a routerLink="/customer/startups" class="btn btn-outline-navy btn-sm">Browse Startups</a>
                  <a routerLink="/customer/products" class="btn btn-gold btn-sm">Browse Products</a>
                </div>
              </div>
            } @else {
              <!-- Thread Header -->
              <div class="d-flex justify-content-between align-items-center p-3 border-bottom bg-header">
                <div class="d-flex align-items-center gap-3">
                  <!-- Mobile Back Button -->
                  <button type="button" class="btn btn-sm btn-outline-navy d-md-none rounded-circle p-1 px-2" (click)="clearActiveThread()">
                    ←
                  </button>
                  <div class="vendor-avatar rounded-circle d-flex align-items-center justify-content-center text-white fw-bold"
                    [style.background]="getAvatarColor(activePartnerName())">
                    @if (activePartnerLogo()) {
                      <img [src]="activePartnerLogo()" alt="logo" class="w-100 h-100 rounded-circle object-fit-cover" />
                    } @else {
                      {{ getInitials(activePartnerName()) }}
                    }
                  </div>
                  <div>
                    <h6 class="fw-semibold text-navy mb-0">{{ activePartnerName() }}</h6>
                    <div class="d-flex align-items-center gap-2 small">
                      @if (activePartnerStartup()) {
                        <span class="text-gold fw-medium">{{ activePartnerStartup() }}</span>
                        <span class="text-muted">•</span>
                      }
                      <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-2 py-0" style="font-size: 0.65rem;">
                        Verified Founder
                      </span>
                    </div>
                  </div>
                </div>

                <div class="d-flex gap-2">
                  <a routerLink="/customer/demos" class="btn btn-sm btn-outline-navy d-none d-sm-inline-flex align-items-center gap-1">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                    Schedule Demo
                  </a>
                </div>
              </div>

              <!-- Message History Feed -->
              <div #scrollContainer class="message-feed flex-grow-1 overflow-y-auto p-4 d-flex flex-column gap-3">
                @if (isLoadingMessages()) {
                  <div class="text-center py-5 text-muted my-auto">
                    <div class="spinner-border spinner-border-sm text-gold mb-2" role="status"></div>
                    <div class="small">Retrieving message history...</div>
                  </div>
                } @else if (messages().length === 0) {
                  <div class="text-center py-5 my-auto text-muted">
                    <div class="fs-2 text-gold mb-2">👋</div>
                    <h6 class="fw-bold text-navy">Start your conversation with {{ activePartnerName() }}</h6>
                    <p class="text-slate small mb-0">Ask about pricing models, security compliance, customized feature roadmaps, or API integrations.</p>
                  </div>
                } @else {
                  @for (msg of messages(); track msg.id) {
                    <div class="d-flex flex-column" [class.align-items-end]="isMyMessage(msg)" [class.align-items-start]="!isMyMessage(msg)">
                      <div class="small text-slate mb-1 px-1" style="font-size: 0.72rem;">
                        {{ isMyMessage(msg) ? 'You' : (msg.senderName || activePartnerName()) }} • {{ msg.createdAt | istDate:'time' }}
                      </div>

                      <div
                        class="p-3 rounded-4 shadow-sm"
                        [style.max-width]="'75%'"
                        [ngClass]="isMyMessage(msg) ? 'chat-bubble-me' : 'chat-bubble-partner'">
                        <div class="message-text" style="white-space: pre-wrap; word-break: break-word;">{{ msg.content }}</div>
                      </div>

                      <div class="px-2 mt-1" style="font-size: 0.65rem; opacity: 0.7;">
                        @if (isMyMessage(msg)) {
                          <span>{{ msg.isRead ? '✓✓ Read' : '✓ Sent' }}</span>
                        }
                      </div>
                    </div>
                  }
                }
              </div>

              <!-- Message Input Footer -->
              <div class="p-3 border-top bg-input-area" style="border-color: var(--border-color) !important;">
                @if (sendError()) {
                  <div class="alert alert-danger py-1 px-3 small rounded-3 mb-2 d-flex justify-content-between align-items-center">
                    <span>{{ sendError() }}</span>
                    <button type="button" class="btn-close btn-close-white small" (click)="sendError.set(null)"></button>
                  </div>
                }

                <form (ngSubmit)="sendMessage()" class="d-flex gap-2 align-items-center">
                  <input
                    type="text"
                    class="form-control rounded-pill px-3 py-2 bg-light border"
                    placeholder="Type your message to founder... (Press Enter to send)"
                    [(ngModel)]="newMessageText"
                    name="messageInput"
                    [disabled]="isSending()"
                    autocomplete="off" />

                  <button
                    type="submit"
                    class="btn btn-gold rounded-pill px-4 py-2 fw-semibold d-flex align-items-center gap-2 flex-shrink-0"
                    [disabled]="!newMessageText.trim() || isSending()">
                    @if (isSending()) {
                      <span class="spinner-border spinner-border-sm" role="status"></span>
                    } @else {
                      <span>Send</span>
                      <span>➤</span>
                    }
                  </button>
                </form>
              </div>

            }

          </div>

        </div>
      </div>
    </div>
  `,
  styles: [`
    .cursor-pointer { cursor: pointer; }
    .transition-all { transition: all 0.2s ease-in-out; }

    .thread-card {
      background-color: transparent;
      border-color: var(--border-color) !important;
      &:hover {
        background-color: var(--color-bg-secondary);
      }
      &.active-thread {
        background-color: rgba(233, 184, 95, 0.15) !important;
        border-color: #E9B85F !important;
      }
      &.unread-thread {
        border-left: 3px solid #E9B85F !important;
      }
    }

    .vendor-avatar {
      width: 44px;
      height: 44px;
      font-size: 1.1rem;
    }

    .chat-bubble-me {
      background-color: #101D36;
      color: #FFFFFF;
      border-bottom-right-radius: 4px;
    }

    .chat-bubble-partner {
      background-color: #FFFFFF;
      color: #101D36;
      border: 1px solid var(--border-color);
      border-bottom-left-radius: 4px;
    }

    :host-context([data-theme="dark"]) .chat-bubble-me,
    :host-context(.dark-theme) .chat-bubble-me {
      background-color: #E9B85F;
      color: #101D36;
      font-weight: 500;
    }

    :host-context([data-theme="dark"]) .chat-bubble-partner,
    :host-context(.dark-theme) .chat-bubble-partner {
      background-color: #222E42;
      color: #F5F7FA;
      border-color: #344155;
    }
  `]
})
export class CustomerMessagesComponent implements OnInit, OnDestroy {
  private messageService = inject(MessageService);
  private route = inject(ActivatedRoute);
  authService = inject(AuthService);

  @ViewChild('scrollContainer') private scrollContainer?: ElementRef;

  conversations = signal<ConversationSummary[]>([]);
  messages = signal<ChatMessage[]>([]);

  activePartnerId = signal<number | null>(null);
  activePartnerName = signal<string>('');
  activePartnerStartup = signal<string>('');
  activePartnerLogo = signal<string>('');

  newMessageText = '';
  searchQuery = '';

  isLoadingList = signal(true);
  isLoadingMessages = signal(false);
  isSending = signal(false);
  sendError = signal<string | null>(null);

  private pollSub?: Subscription;

  unreadTotal = computed(() => {
    return this.conversations().reduce((acc, c) => acc + (c.unreadCount || 0), 0);
  });

  filteredConversations = computed(() => {
    const q = this.searchQuery.toLowerCase().trim();
    if (!q) return this.conversations();
    return this.conversations().filter(c =>
      c.partnerName.toLowerCase().includes(q) ||
      (c.partnerStartupName && c.partnerStartupName.toLowerCase().includes(q)) ||
      (c.lastMessage && c.lastMessage.toLowerCase().includes(q))
    );
  });

  ngOnInit(): void {
    this.loadConversations(true);

    // Check query params if navigated with ?partnerId=...
    this.route.queryParams.subscribe(params => {
      const pId = params['partnerId'] ? Number(params['partnerId']) : null;
      if (pId) {
        const pName = params['partnerName'] || 'Founder';
        const pStartup = params['startupName'] || '';
        const pLogo = params['startupLogo'] || '';
        this.selectThread(pId, pName, pStartup, pLogo);
      }
    });

    // Start 4-second reactive polling for real-time messages
    this.pollSub = interval(4000).subscribe(() => {
      this.pollUpdates();
    });
  }

  ngOnDestroy(): void {
    this.pollSub?.unsubscribe();
  }

  loadConversations(initial = false): void {
    if (initial) this.isLoadingList.set(true);
    this.messageService.getConversations().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.conversations.set(res.data);
          // If no active thread and we have threads, default to first thread if not in mobile view
          if (!this.activePartnerId() && res.data.length > 0 && !this.isMobileView()) {
            const first = res.data[0];
            this.selectThread(first.partnerId, first.partnerName, first.partnerStartupName, first.partnerLogoUrl);
          }
        }
        this.isLoadingList.set(false);
      },
      error: () => this.isLoadingList.set(false)
    });
  }

  selectThread(partnerId: number, partnerName: string, startupName?: string, logoUrl?: string): void {
    this.activePartnerId.set(partnerId);
    this.activePartnerName.set(partnerName);
    this.activePartnerStartup.set(startupName || '');
    this.activePartnerLogo.set(logoUrl || '');
    this.sendError.set(null);

    this.isLoadingMessages.set(true);
    this.messageService.getConversation(partnerId).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.messages.set(res.data);
          this.scrollToBottom();
          // Update conversation unread count locally
          this.conversations.update(list => list.map(c => c.partnerId === partnerId ? { ...c, unreadCount: 0 } : c));
        }
        this.isLoadingMessages.set(false);
      },
      error: () => this.isLoadingMessages.set(false)
    });
  }

  clearActiveThread(): void {
    this.activePartnerId.set(null);
  }

  sendMessage(): void {
    const partnerId = this.activePartnerId();
    const content = this.newMessageText.trim();
    if (!partnerId || !content) return;

    this.isSending.set(true);
    this.sendError.set(null);

    this.messageService.sendMessage({
      recipientId: partnerId,
      content: content
    }).subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.messages.update(list => [...list, res.data]);
          this.newMessageText = '';
          this.scrollToBottom();
          // Refresh list to keep lastMessage updated
          this.loadConversations(false);
        }
        this.isSending.set(false);
      },
      error: (err) => {
        this.isSending.set(false);
        this.sendError.set(err.error?.message || 'Failed to send message. Please check connection and try again.');
      }
    });
  }

  private pollUpdates(): void {
    const activeId = this.activePartnerId();
    if (activeId) {
      this.messageService.getConversation(activeId).subscribe({
        next: (res) => {
          if (res.success && res.data) {
            if (res.data.length !== this.messages().length) {
              this.messages.set(res.data);
              this.scrollToBottom();
            }
          }
        }
      });
    }
    // Refresh conversation list unread badges
    this.messageService.getConversations().subscribe({
      next: (res) => {
        if (res.success && res.data) {
          this.conversations.set(res.data);
        }
      }
    });
  }

  isMyMessage(msg: ChatMessage): boolean {
    const myId = this.authService.currentUser()?.id;
    return msg.senderId === myId;
  }

  isMobileView(): boolean {
    return window.innerWidth < 768;
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      if (this.scrollContainer?.nativeElement) {
        this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
      }
    }, 100);
  }

  getInitials(name: string): string {
    if (!name) return 'V';
    return name.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
  }

  getAvatarColor(name: string): string {
    const colors = ['#1E3A8A', '#0D9488', '#B45309', '#6D28D9', '#BE185D', '#047857'];
    let hash = 0;
    for (let i = 0; i < (name || '').length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  }
}
