import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';
import { AuthService } from '../../../core/services/auth.service';
import { AppointmentService } from '../../../core/services/appointment.service';
import { AppointmentType } from '../../../core/models/appointment.models';
import { IstDatePipe } from '../../../shared/pipes/ist-date.pipe';

interface MessageItem {
  id: number;
  senderId: number;
  recipientId: number;
  content: string;
  createdAt: string;
  isRead?: boolean;
}

interface ConversationThread {
  partnerId: number;
  partnerName: string;
  partnerRole: string;
  partnerFirm: string;
  lastMessage: string;
  lastTimestamp: string;
  unreadCount: number;
  messages: MessageItem[];
}

@Component({
  selector: 'app-founder-messages',
  standalone: true,
  imports: [CommonModule, FormsModule, IstDatePipe],
  template: `
    <div class="founder-messages-page">
      <!-- Page Header -->
      <div class="vb-page-header">
        <div>
          <div class="vb-eyebrow">Direct Messaging</div>
          <h1 class="vb-page-title">Messages &amp; Deal Communications</h1>
          <p class="vb-page-subtitle">Direct encrypted channels with venture funds, angel syndicates, and enterprise buyers</p>
        </div>
      </div>

      <!-- Main Two-Panel Chat UI -->
      <div class="vb-surface overflow-hidden chat-container" style="height: 640px;">
        <div class="row g-0 h-100">

          <!-- LEFT PANEL: Conversations List -->
          <div class="col-md-4 col-lg-4 border-end d-flex flex-column h-100 vb-subtle-card">
            <!-- Thread Search & Filter -->
            <div class="p-3 border-bottom bg-white">
              <div class="d-flex justify-content-between align-items-center mb-2">
                <h6 class="fw-semibold text-navy mb-0">Conversations</h6>
                <span class="badge-gold-subtle" style="font-size: 0.7rem;">{{ filteredThreads().length }} Threads</span>
              </div>
              <div class="input-group input-group-sm">
                <span class="input-group-text">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/></svg>
                </span>
                <input
                  type="text"
                  class="form-control"
                  placeholder="Search investors or topics..."
                  [(ngModel)]="searchQuery"
                  (ngModelChange)="applySearch()" />
              </div>
            </div>

            <!-- Thread Items Feed -->
            <div class="flex-grow-1 overflow-y-auto p-2">
              @if (filteredThreads().length === 0) {
                <div class="text-center py-5 text-muted small">
                  <p class="mb-0">No conversations match your search.</p>
                </div>
              } @else {
                <div class="d-flex flex-column gap-1">
                  @for (c of filteredThreads(); track c.partnerId) {
                    <div
                      class="thread-card p-3 rounded-3 cursor-pointer transition-all border"
                      [class.active-thread]="activePartnerId === c.partnerId"
                      (click)="selectThread(c)">
                      <div class="d-flex align-items-center gap-2">
                        <!-- Partner Avatar -->
                        <div class="partner-avatar flex-shrink-0 d-flex align-items-center justify-content-center fw-bold text-navy position-relative">
                          {{ c.partnerName.slice(0, 2).toUpperCase() }}
                          <span class="online-dot"></span>
                        </div>

                        <div class="flex-grow-1 overflow-hidden">
                          <div class="d-flex justify-content-between align-items-center mb-1">
                            <span class="fw-bold text-navy small text-truncate">{{ c.partnerName }}</span>
                            <span class="text-muted" style="font-size: 0.68rem;">{{ c.lastTimestamp }}</span>
                          </div>
                          <div class="text-muted small text-truncate" style="font-size: 0.72rem;">{{ c.partnerFirm }}</div>
                          <div class="d-flex justify-content-between align-items-center mt-1">
                            <p class="text-slate small mb-0 text-truncate" style="font-size: 0.78rem;">{{ c.lastMessage }}</p>
                            @if (c.unreadCount > 0) {
                              <span class="badge rounded-pill bg-danger text-white flex-shrink-0 ms-1" style="font-size: 0.65rem;">
                                {{ c.unreadCount }}
                              </span>
                            }
                          </div>
                        </div>
                      </div>
                    </div>
                  }
                </div>
              }
            </div>
          </div>

          <!-- RIGHT PANEL: Active Chat Window -->
          <div class="col-md-8 col-lg-8 d-flex flex-column h-100">
            @if (!activeThread) {
              <div class="vb-empty-state h-100 border-0 p-5">
                <div class="vb-empty-icon mb-3">
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>
                </div>
                <h5 class="fw-semibold text-navy mb-1">Select a Conversation Thread</h5>
                <p class="text-slate small mb-0" style="max-width: 320px;">
                  Choose an institutional investor or prospective customer from the left list to review history and send secure messages.
                </p>
              </div>
            } @else {
              <!-- Chat Header -->
              <div class="chat-header d-flex justify-content-between align-items-center px-4 py-3 border-bottom">
                <div class="d-flex align-items-center gap-3">
                  <div class="partner-avatar flex-shrink-0 d-flex align-items-center justify-content-center fw-bold text-navy">
                    {{ activeThread.partnerName.slice(0, 2).toUpperCase() }}
                  </div>
                  <div>
                    <h6 class="fw-semibold text-navy mb-0">{{ activeThread.partnerName }}</h6>
                    <div class="d-flex align-items-center gap-2">
                      <span class="text-slate small" style="font-size: 0.75rem;">{{ activeThread.partnerFirm }}</span>
                      <span class="badge-status-accepted status-badge" style="font-size: 0.65rem; padding: 0.15rem 0.5rem;">
                        Verified VC
                      </span>
                    </div>
                  </div>
                </div>

                <div class="d-flex gap-2">
                  <button type="button" class="btn btn-outline-navy btn-sm py-1 px-3 fw-semibold d-inline-flex align-items-center gap-1" (click)="openScheduleModal()">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="4" width="18" height="18" rx="2" ry="2"></rect><line x1="16" y1="2" x2="16" y2="6"></line><line x1="8" y1="2" x2="8" y2="6"></line><line x1="3" y1="10" x2="21" y2="10"></line></svg>
                    Schedule Call
                  </button>
                </div>
              </div>

              <!-- Message History Scroll Area -->
              <div class="message-feed flex-grow-1 overflow-y-auto p-4 pe-3 vb-subtle-surface">
                <div class="text-center mb-3">
                  <span class="badge bg-light text-muted border small px-3 py-1 rounded-pill">End-to-End Encrypted Deal Room Communication</span>
                </div>

                @for (msg of activeThread.messages; track msg.id) {
                  <div class="mb-3 d-flex" [class.justify-content-end]="msg.senderId === currentUserId" [class.justify-content-start]="msg.senderId !== currentUserId">
                    <div
                      class="message-bubble p-3 rounded-4 shadow-sm"
                      [ngClass]="msg.senderId === currentUserId ? 'bubble-founder' : 'bubble-partner'"
                      style="max-width: 72%;">
                      <div class="message-text small lh-sm">{{ msg.content }}</div>
                      <div class="text-end mt-1 d-flex align-items-center justify-content-end gap-1" style="font-size: 0.65rem; opacity: 0.75;">
                        <span>{{ msg.createdAt | istDate:'time' }}</span>
                        @if (msg.senderId === currentUserId) {
                          <span>✓✓</span>
                        }
                      </div>
                    </div>
                  </div>
                }
              </div>

              <!-- Message Input Box -->
              <div class="chat-input-area p-3 border-top bg-white">
                <form (ngSubmit)="sendMessage()" class="d-flex gap-2 align-items-center">
                  <input
                    type="text"
                    class="form-control rounded-pill px-3 py-2"
                    placeholder="Type your message to {{ activeThread.partnerName }}..."
                    [(ngModel)]="newMessageText"
                    name="messageInput"
                    autocomplete="off" />
                  <button
                    type="submit"
                    class="btn btn-gold rounded-pill px-4 py-2 flex-shrink-0"
                    [disabled]="!newMessageText.trim()">
                    Send ➔
                  </button>
                </form>
              </div>
            }
          </div>

        </div>
      </div>

      <!-- Schedule Call Modal Overlay -->
      @if (showScheduleModal && activeThread) {
        <div class="vb-modal-overlay">
          <div class="vb-modal-container p-4" style="max-width: 520px;">
            <div class="d-flex justify-content-between align-items-center pb-3 border-bottom mb-3">
              <div>
                <h5 class="fw-bold text-navy mb-0">Schedule Meeting / Pitch Session</h5>
                <span class="text-slate small">With {{ activeThread.partnerName }} • {{ activeThread.partnerFirm }}</span>
              </div>
              <button type="button" class="btn-close" (click)="closeScheduleModal()"></button>
            </div>

            @if (scheduleSuccessMsg) {
              <div class="alert alert-success py-2 px-3 small rounded-3 mb-3">
                {{ scheduleSuccessMsg }}
              </div>
            }

            @if (scheduleErrorMsg) {
              <div class="alert alert-danger py-2 px-3 small rounded-3 mb-3">
                {{ scheduleErrorMsg }}
              </div>
            }

            <form (ngSubmit)="submitScheduleCall()">
              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy">Meeting Title / Topic</label>
                <input
                  type="text"
                  class="form-control rounded-3"
                  [(ngModel)]="scheduleForm.title"
                  name="modalTitle"
                  placeholder="e.g. Series A Pitch & Cap Table Review"
                  required />
              </div>

              <div class="row g-2 mb-3">
                <div class="col-sm-6">
                  <label class="form-label small fw-semibold text-navy">Meeting Type</label>
                  <select class="form-select rounded-3" [(ngModel)]="scheduleForm.meetingType" name="modalMeetingType">
                    <option value="PITCH_MEETING">Investor Pitch Session</option>
                    <option value="PRODUCT_DEMO">Enterprise Product Demo</option>
                    <option value="PARTNERSHIP_DISCUSSION">Strategic Partnership</option>
                    <option value="MENTORSHIP">Founder Mentorship</option>
                  </select>
                </div>
                <div class="col-sm-6">
                  <label class="form-label small fw-semibold text-navy">Duration</label>
                  <select class="form-select rounded-3" [(ngModel)]="scheduleForm.durationMinutes" name="modalDuration">
                    <option [ngValue]="30">30 Minutes</option>
                    <option [ngValue]="45">45 Minutes</option>
                    <option [ngValue]="60">60 Minutes</option>
                  </select>
                </div>
              </div>

              <div class="mb-3">
                <label class="form-label small fw-semibold text-navy">Proposed Date & Time (IST)</label>
                <input
                  type="datetime-local"
                  class="form-control rounded-3"
                  [(ngModel)]="scheduleForm.scheduledTime"
                  name="modalScheduledTime"
                  [min]="minScheduleDateTime"
                  required />
              </div>

              <div class="mb-4">
                <label class="form-label small fw-semibold text-navy">Agenda / Discussion Points</label>
                <textarea
                  class="form-control rounded-3"
                  rows="3"
                  [(ngModel)]="scheduleForm.notes"
                  name="modalNotes"
                  placeholder="Key discussion topics, unit economics, data room review...">
                </textarea>
              </div>

              <div class="d-flex justify-content-end gap-2 border-top pt-3">
                <button type="button" class="btn btn-light rounded-pill px-3" (click)="closeScheduleModal()">Cancel</button>
                <button
                  type="submit"
                  class="btn btn-gold rounded-pill px-4 fw-semibold"
                  [disabled]="isScheduling || !scheduleForm.title.trim() || !scheduleForm.scheduledTime">
                  {{ isScheduling ? 'Sending Request...' : 'Send Meeting Request' }}
                </button>
              </div>
            </form>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .chat-container {
      border: 1px solid var(--border-light) !important;
    }
    .cursor-pointer { cursor: pointer; }
    .thread-card {
      background-color: var(--color-card-primary);
      border-color: var(--border-light) !important;
    }
    .thread-card:hover {
      background-color: var(--color-bg-secondary);
    }
    .active-thread {
      background: rgba(197, 138, 40, 0.12) !important;
      border-color: var(--color-gold) !important;
    }
    .partner-avatar {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background-color: var(--color-bg-secondary);
      border: 1.5px solid var(--border-light);
      font-size: 0.82rem;
    }
    .online-dot {
      position: absolute;
      bottom: 0;
      right: 0;
      width: 9px;
      height: 9px;
      background-color: #10b981;
      border: 1.5px solid var(--color-card-primary);
      border-radius: 50%;
    }
    .bubble-founder {
      background-color: #101d36;
      color: #ffffff;
      border-bottom-right-radius: 4px !important;
    }
    .bubble-partner {
      background-color: var(--color-card-primary);
      color: var(--color-text-primary);
      border: 1px solid var(--border-light);
      border-bottom-left-radius: 4px !important;
    }
    :host-context([data-theme="dark"]) .bubble-founder {
      background-color: #E9B85F;
      color: #101D36;
      font-weight: 500;
    }
    .vb-modal-overlay {
      position: fixed;
      top: 0;
      left: 0;
      right: 0;
      bottom: 0;
      background: rgba(16, 29, 54, 0.6);
      backdrop-filter: blur(4px);
      z-index: 1050;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 1rem;
    }
    .vb-modal-container {
      background: var(--color-card-primary);
      color: var(--color-text-primary);
      border: 1px solid var(--border-color);
      border-radius: 1rem;
      box-shadow: 0 20px 40px rgba(0,0,0,0.2);
      width: 100%;
    }
  `]
})
export class FounderMessagesComponent implements OnInit {
  private http = inject(HttpClient);
  authService = inject(AuthService);
  private appointmentService = inject(AppointmentService);

  threads = signal<ConversationThread[]>([]);
  filteredThreads = signal<ConversationThread[]>([]);
  activeThread: ConversationThread | null = null;
  activePartnerId: number | null = null;
  newMessageText = '';
  searchQuery = '';
  currentUserId = 2; // Default founder ID

  // Schedule Call Modal State
  showScheduleModal = false;
  isScheduling = false;
  scheduleSuccessMsg = '';
  scheduleErrorMsg = '';
  minScheduleDateTime = '';

  scheduleForm = {
    title: '',
    meetingType: 'PITCH_MEETING' as AppointmentType,
    durationMinutes: 30,
    scheduledTime: '',
    notes: ''
  };

  openScheduleModal(): void {
    if (!this.activeThread) return;
    const now = new Date();
    const tomorrow = new Date(now.getTime() + 24 * 60 * 60 * 1000);
    const yr = tomorrow.getFullYear();
    const mo = String(tomorrow.getMonth() + 1).padStart(2, '0');
    const da = String(tomorrow.getDate()).padStart(2, '0');
    this.minScheduleDateTime = `${yr}-${mo}-${da}T09:00`;

    this.scheduleForm = {
      title: `Strategic Pitch Session with ${this.activeThread.partnerName}`,
      meetingType: 'PITCH_MEETING',
      durationMinutes: 30,
      scheduledTime: `${yr}-${mo}-${da}T11:00`,
      notes: ''
    };
    this.scheduleSuccessMsg = '';
    this.scheduleErrorMsg = '';
    this.showScheduleModal = true;
  }

  closeScheduleModal(): void {
    this.showScheduleModal = false;
    this.isScheduling = false;
  }

  submitScheduleCall(): void {
    if (!this.activeThread || !this.scheduleForm.title.trim() || !this.scheduleForm.scheduledTime) return;

    this.isScheduling = true;
    this.scheduleErrorMsg = '';
    this.scheduleSuccessMsg = '';

    let isoTime = this.scheduleForm.scheduledTime;
    if (isoTime.length === 16) {
      isoTime += ':00';
    }

    const payload = {
      recipientId: this.activeThread.partnerId,
      title: this.scheduleForm.title.trim(),
      meetingType: this.scheduleForm.meetingType,
      durationMinutes: this.scheduleForm.durationMinutes,
      scheduledTime: isoTime,
      notes: this.scheduleForm.notes ? this.scheduleForm.notes.trim() : undefined
    };

    this.appointmentService.createAppointment(payload).subscribe({
      next: (res) => {
        this.isScheduling = false;
        if (res.success || res.data) {
          const formatted = new Date(isoTime).toLocaleString('en-IN', {
            day: 'numeric',
            month: 'short',
            hour: 'numeric',
            minute: '2-digit',
            hour12: true
          });
          const noteText = `📅 Scheduled a meeting: "${payload.title}" for ${formatted}. Status: PENDING confirmation.`;

          const newMsg: MessageItem = {
            id: Date.now(),
            senderId: this.currentUserId,
            recipientId: this.activeThread!.partnerId,
            content: noteText,
            createdAt: new Date().toISOString()
          };
          this.activeThread!.messages.push(newMsg);
          this.activeThread!.lastMessage = noteText;
          this.activeThread!.lastTimestamp = 'Just now';

          this.scheduleSuccessMsg = 'Meeting request submitted successfully! Status: PENDING';
          setTimeout(() => {
            this.closeScheduleModal();
          }, 1200);
        } else {
          this.scheduleErrorMsg = res.message || 'Failed to schedule meeting.';
        }
      },
      error: (err) => {
        this.isScheduling = false;
        this.scheduleErrorMsg = err.error?.message || 'Could not schedule meeting. Please try again.';
      }
    });
  }

  // Fictional realistic India-first demo threads for startup networking
  private demoThreads: ConversationThread[] = [
    {
      partnerId: 3,
      partnerName: 'Vikramaditya Singhania',
      partnerRole: 'Managing Partner',
      partnerFirm: 'Sterling India Ventures • Mumbai',
      lastMessage: 'Let us schedule the cap table and unit economics review on Thursday.',
      lastTimestamp: '11:45 AM',
      unreadCount: 1,
      messages: [
        {
          id: 1,
          senderId: 3,
          recipientId: 2,
          content: 'Hi Arjun, loved the Series A pitch deck for NexaAI Technologies. Your BFSI traction in Mumbai is remarkable.',
          createdAt: new Date(Date.now() - 3600000 * 4).toISOString()
        },
        {
          id: 2,
          senderId: 2,
          recipientId: 3,
          content: 'Vanakam Vikramaditya. Thank you! We scaled to ₹78 Lakhs ARR with 240% YoY expansion across 4 major private banks.',
          createdAt: new Date(Date.now() - 3600000 * 3).toISOString()
        },
        {
          id: 3,
          senderId: 3,
          recipientId: 2,
          content: 'Impressive metrics. What is your planned timeline for closing this ₹4.5 Crore round?',
          createdAt: new Date(Date.now() - 3600000 * 2).toISOString()
        },
        {
          id: 4,
          senderId: 2,
          recipientId: 3,
          content: 'We have ₹2 Crores soft-committed from institutional angels. Aiming for full term sheet sign-off by end of next month.',
          createdAt: new Date(Date.now() - 3600000).toISOString()
        },
        {
          id: 5,
          senderId: 3,
          recipientId: 2,
          content: 'Let us schedule the cap table and unit economics review on Thursday.',
          createdAt: new Date(Date.now() - 600000).toISOString()
        }
      ]
    },
    {
      partnerId: 102,
      partnerName: 'Priya Nair',
      partnerRole: 'Principal',
      partnerFirm: 'Peak XV Partners (Surge) • Bengaluru',
      lastMessage: 'Could you share the DPIIT recognition number and MCA filing?',
      lastTimestamp: 'Yesterday',
      unreadCount: 0,
      messages: [
        {
          id: 11,
          senderId: 102,
          recipientId: 2,
          content: 'Hello Arjun! We are tracking NexaAI in our FinTech & AI thesis list.',
          createdAt: new Date(Date.now() - 86400000).toISOString()
        },
        {
          id: 12,
          senderId: 2,
          recipientId: 102,
          content: 'Glad to connect Priya! Our DPIIT recognition is verified on VentureBridge with MCA compliance.',
          createdAt: new Date(Date.now() - 86400000 + 1800000).toISOString()
        },
        {
          id: 13,
          senderId: 102,
          recipientId: 2,
          content: 'Could you share the DPIIT recognition number and MCA filing?',
          createdAt: new Date(Date.now() - 86400000 + 3600000).toISOString()
        }
      ]
    },
    {
      partnerId: 103,
      partnerName: 'Arjun Kapoor',
      partnerRole: 'VP Digital Transformation',
      partnerFirm: 'Tata Digital Solutions • Gurugram',
      lastMessage: 'Security compliance questionnaire passed our internal legal review.',
      lastTimestamp: '2 days ago',
      unreadCount: 0,
      messages: [
        {
          id: 21,
          senderId: 103,
          recipientId: 2,
          content: 'Hello, our enterprise architecture team evaluated your ContractIntel AI offering.',
          createdAt: new Date(Date.now() - 172800000).toISOString()
        },
        {
          id: 22,
          senderId: 2,
          recipientId: 103,
          content: 'Hi Arjun! We support on-premise VPC deployments and SOC2 compliant tokenization.',
          createdAt: new Date(Date.now() - 172800000 + 3600000).toISOString()
        },
        {
          id: 23,
          senderId: 103,
          recipientId: 2,
          content: 'Security compliance questionnaire passed our internal legal review.',
          createdAt: new Date(Date.now() - 172800000 + 7200000).toISOString()
        }
      ]
    }
  ];

  ngOnInit(): void {
    const user = this.authService.currentUser();
    if (user && user.id) {
      this.currentUserId = user.id;
    }
    this.loadConversations();
  }

  loadConversations(): void {
    this.http.get<any>(`${environment.apiUrl}/messages/conversations`).subscribe({
      next: (res) => {
        if (res.success && res.data && res.data.length > 0) {
          const mapped: ConversationThread[] = res.data.map((c: any) => ({
            partnerId: c.partnerId,
            partnerName: c.partnerName,
            partnerRole: c.partnerRole || 'Participant',
            partnerFirm: c.partnerFirm || 'Venture Network',
            lastMessage: c.lastMessage || 'Connected on VentureBridge',
            lastTimestamp: 'Recent',
            unreadCount: c.unreadCount || 0,
            messages: []
          }));
          this.threads.set(mapped);
          this.filteredThreads.set(mapped);
          this.selectThread(mapped[0]);
        } else {
          this.threads.set(this.demoThreads);
          this.filteredThreads.set(this.demoThreads);
          this.selectThread(this.demoThreads[0]);
        }
      },
      error: () => {
        this.threads.set(this.demoThreads);
        this.filteredThreads.set(this.demoThreads);
        this.selectThread(this.demoThreads[0]);
      }
    });
  }

  applySearch(): void {
    const q = this.searchQuery.trim().toLowerCase();
    if (!q) {
      this.filteredThreads.set(this.threads());
      return;
    }
    this.filteredThreads.set(
      this.threads().filter(t =>
        t.partnerName.toLowerCase().includes(q) ||
        t.partnerFirm.toLowerCase().includes(q) ||
        t.lastMessage.toLowerCase().includes(q)
      )
    );
  }

  selectThread(thread: ConversationThread): void {
    this.activeThread = thread;
    this.activePartnerId = thread.partnerId;
    thread.unreadCount = 0;

    // If already has messages from demo, use them; otherwise fetch from API
    if (thread.messages.length === 0) {
      this.http.get<any>(`${environment.apiUrl}/messages/conversations/${thread.partnerId}`).subscribe({
        next: (res) => {
          if (res.success && res.data && res.data.length > 0) {
            thread.messages = res.data;
          }
        }
      });
    }
  }

  sendMessage(): void {
    if (!this.activeThread || !this.newMessageText.trim()) return;

    const text = this.newMessageText.trim();
    const newMsg: MessageItem = {
      id: Date.now(),
      senderId: this.currentUserId,
      recipientId: this.activeThread.partnerId,
      content: text,
      createdAt: new Date().toISOString()
    };

    this.activeThread.messages.push(newMsg);
    this.activeThread.lastMessage = text;
    this.activeThread.lastTimestamp = 'Just now';
    this.newMessageText = '';

    // Send to backend API
    this.http.post<any>(`${environment.apiUrl}/messages/send`, {
      recipientId: this.activeThread.partnerId,
      content: text
    }).subscribe({
      next: () => {},
      error: () => {}
    });
  }
}
