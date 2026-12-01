export interface NavItem {
  label: string;
  route?: string;
  icon?: string;
  badgeText?: string | number | null;
  badgeVariant?: 'gold' | 'success' | 'warning' | 'danger' | 'info' | 'secondary';
  isRestricted?: boolean;
  restrictedReason?: string;
  isSectionHeader?: boolean;
  isAction?: boolean; // e.g. Logout
  actionName?: string;
  children?: NavItem[];
}

export interface RoleNavConfig {
  role: 'FOUNDER' | 'INVESTOR' | 'CUSTOMER' | 'ADMIN';
  roleLabel: string;
  roleBadgeText: string;
  badgeColor: string;
  badgeBg: string;
  items: NavItem[];
}
