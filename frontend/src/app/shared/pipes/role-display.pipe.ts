import { Pipe, PipeTransform } from '@angular/core';

export function formatRole(role?: string | null): string {
  if (!role) return 'User';
  const clean = role.replace(/^ROLE_/, '').toUpperCase().trim();
  switch (clean) {
    case 'FOUNDER': return 'Founder';
    case 'INVESTOR': return 'Investor';
    case 'CUSTOMER': return 'Customer';
    case 'ADMIN': return 'Admin';
    default:
      return clean.charAt(0) + clean.slice(1).toLowerCase();
  }
}

export function getRoleBadgeClass(role?: string | null): string {
  if (!role) return 'bg-light text-navy border';
  const clean = role.replace(/^ROLE_/, '').toUpperCase().trim();
  switch (clean) {
    case 'FOUNDER':
      return 'bg-warning-subtle text-warning-emphasis border border-warning-subtle';
    case 'INVESTOR':
      return 'bg-success-subtle text-success border border-success-subtle';
    case 'CUSTOMER':
      return 'bg-info-subtle text-info border border-info-subtle';
    case 'ADMIN':
      return 'bg-primary-subtle text-primary border border-primary-subtle';
    default:
      return 'bg-light text-navy border';
  }
}

@Pipe({
  name: 'roleDisplay',
  standalone: true
})
export class RoleDisplayPipe implements PipeTransform {
  transform(value?: string | null): string {
    return formatRole(value);
  }
}
