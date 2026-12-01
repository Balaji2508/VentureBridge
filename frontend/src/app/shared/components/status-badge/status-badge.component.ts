import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-badge',
  standalone: true,
  imports: [CommonModule],
  template: `
    <span class="status-badge" [ngClass]="badgeClass">
      {{ displayLabel }}
    </span>
  `
})
export class StatusBadgeComponent {
  @Input() status: string | null | undefined = '';
  @Input() label?: string;

  get displayLabel(): string {
    if (this.label) return this.label;
    const raw = (this.status || 'UNKNOWN').replace(/_/g, ' ');
    return raw.charAt(0).toUpperCase() + raw.slice(1).toLowerCase();
  }

  get badgeClass(): string {
    const s = (this.status || '').toUpperCase();
    switch (s) {
      case 'VERIFIED':
        return 'status-verified';
      case 'ACTIVE':
        return 'status-active';
      case 'ACCEPTED':
      case 'APPROVED':
      case 'CONFIRMED':
      case 'PAID':
      case 'SUCCESS':
      case 'CAPTURED':
      case 'RESOLVED':
      case 'REPLIED':
        return 'status-accepted';
      case 'COMPLETED':
        return 'status-completed';
      case 'UNDER_REVIEW':
        return 'status-under-review';
      case 'RESCHEDULED':
        return 'status-rescheduled';
      case 'REJECTED':
      case 'FAILED':
      case 'RESUBMISSION_REQUIRED':
      case 'EXPIRED':
        return 'status-rejected';
      case 'CANCELLED':
      case 'DISMISSED':
      case 'INACTIVE':
      case 'NOT_SUBMITTED':
        return 'status-cancelled';
      case 'PENDING':
      case 'NEW':
      case 'OPEN':
      case 'REQUESTED':
      default:
        return 'status-pending';
    }
  }
}
