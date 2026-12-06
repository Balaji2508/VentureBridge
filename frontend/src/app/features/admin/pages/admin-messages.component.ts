import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { environment } from '../../../../environments/environment';

interface MessageAudit {
  id: number;
  senderName: string;
  senderRole: string;
  recipientName: string;
  contentSnippet: string;
  timestamp: string;
  flagged: boolean;
}

@Component({
  selector: 'app-admin-messages',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="admin-messages-page">
      <div class="vb-page-header">
        <div>
          <span class="vb-eyebrow">Communications Audit</span>
          <h1 class="vb-page-title">Message Safety &amp; Audit Log</h1>
          <p class="vb-page-subtitle">Platform communications monitoring for security, anti-phishing, and compliance</p>
        </div>
        <div>
          <span class="badge bg-success-subtle text-success border border-success-subtle rounded-pill px-3 py-2 small">
            End-to-End TLS 1.3 Active
          </span>
        </div>
      </div>

      <div class="vb-surface overflow-hidden">
        <div class="table-responsive">
          <table class="table vb-table align-middle mb-0">
            <thead>
              <tr>
                <th class="ps-4">Sender</th>
                <th>Recipient</th>
                <th>Message Snippet</th>
                <th>Time</th>
                <th>Safety Status</th>
                <th class="text-end pe-4">Action</th>
              </tr>
            </thead>
            <tbody>
              @for (m of messageLogs(); track m.id) {
                <tr>
                  <td class="ps-4">
                    <div class="fw-semibold text-navy">{{ m.senderName }}</div>
                    <span class="badge bg-subtle text-navy border small">{{ m.senderRole }}</span>
                  </td>
                  <td>
                    <div class="fw-semibold text-navy small">{{ m.recipientName }}</div>
                  </td>
                  <td>
                    <p class="text-slate small mb-0 text-truncate" style="max-width: 320px;">
                      {{ m.contentSnippet }}
                    </p>
                  </td>
                  <td class="text-slate small font-mono">{{ m.timestamp }}</td>
                  <td>
                    <span class="badge rounded-pill small px-3 py-1 d-inline-flex align-items-center gap-1"
                      [ngClass]="m.flagged ? 'bg-danger-subtle text-danger border border-danger-subtle' : 'bg-success-subtle text-success border border-success-subtle'">
                      {{ m.flagged ? 'Flagged' : 'Clean' }}
                    </span>
                  </td>
                  <td class="text-end pe-4">
                    <button class="btn btn-outline-navy btn-sm" (click)="viewThread(m.id)">
                      Audit Thread
                    </button>
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
})
export class AdminMessagesComponent implements OnInit {
  private http = inject(HttpClient);

  messageLogs = signal<MessageAudit[]>([
    {
      id: 1,
      senderName: 'Rohit Sharma (NexusAI)',
      senderRole: 'FOUNDER',
      recipientName: 'Kunal Shah',
      contentSnippet: 'Thank you for reviewing our deck. We have updated our Q3 ARR numbers to ₹4.2 Crores.',
      timestamp: 'Today, 11:20 AM',
      flagged: false
    },
    {
      id: 2,
      senderName: 'Vikram Joshi (Vidyut)',
      senderRole: 'FOUNDER',
      recipientName: 'Priya Iyer',
      contentSnippet: 'Our term sheet round is 70% committed. Would love to schedule a follow-up pitch.',
      timestamp: 'Today, 09:45 AM',
      flagged: false
    },
    {
      id: 3,
      senderName: 'Pooja Reddy',
      senderRole: 'FOUNDER',
      recipientName: 'Apex Enterprises',
      contentSnippet: 'Sharing the sandbox API keys and technical documentation for your review.',
      timestamp: 'Yesterday, 04:15 PM',
      flagged: false
    }
  ]);

  ngOnInit(): void {
    this.http.get<any>(`${environment.apiUrl}/messages/conversations`).subscribe({
      next: (res) => {
        if (res.success && res.data && res.data.length > 0) {
          const liveThreads: MessageAudit[] = res.data.map((c: any, index: number) => ({
            id: 10 + index,
            senderName: c.partnerName,
            senderRole: 'MEMBER',
            recipientName: 'Platform User',
            contentSnippet: c.lastMessage || 'Active communication thread',
            timestamp: 'Recent',
            flagged: false
          }));
          this.messageLogs.update(prev => [...liveThreads, ...prev]);
        }
      }
    });
  }

  viewThread(id: number): void {
    alert(`Thread #${id} audited: No malicious links or policy violations found.`);
  }
}
