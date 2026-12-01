import { RoleNavConfig } from '../../shared/components/sidebar/nav.models';

export const FOUNDER_NAV_CONFIG: RoleNavConfig = {
  role: 'FOUNDER',
  roleLabel: 'FOUNDER PORTAL',
  roleBadgeText: 'FOUNDER',
  badgeColor: '#C58A28',
  badgeBg: 'rgba(197, 138, 40, 0.12)',
  items: [
    { label: 'Dashboard', route: '/founder/dashboard', icon: 'layout-dashboard' },
    { label: 'My Startup', route: '/founder/startups', icon: 'rocket' },
    { label: 'Manage Products', route: '/founder/products', icon: 'package' },
    { label: 'Investor Discovery', route: '/founder/investors', icon: 'compass' },
    { label: 'Pitch Desk', route: '/founder/pitch-deck', icon: 'presentation' },
    { label: 'Appointments', route: '/founder/appointments', icon: 'calendar' },
    {
      label: 'Startup Verification',
      route: '/founder/verification',
      icon: 'shield-check',
      badgeText: 'Status',
      badgeVariant: 'warning'
    },
    { label: 'Subscription & Plans', route: '/founder/subscription', icon: 'credit-card' },
    { label: 'Help & Support', route: '/founder/support', icon: 'help-circle' },
    { label: 'Logout', isAction: true, actionName: 'logout', icon: 'log-out' }
  ]
};
