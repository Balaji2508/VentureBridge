import { RoleNavConfig } from '../../shared/components/sidebar/nav.models';

export const INVESTOR_NAV_CONFIG: RoleNavConfig = {
  role: 'INVESTOR',
  roleLabel: 'INVESTOR PORTAL',
  roleBadgeText: 'INVESTOR',
  badgeColor: '#10B981',
  badgeBg: 'rgba(16, 185, 129, 0.12)',
  items: [
    { label: 'Dashboard', route: '/investor/dashboard', icon: 'layout-dashboard' },
    { label: 'Explore Startups', route: '/investor/explore', icon: 'search' },
    { label: 'Pitch Deck Requests', route: '/investor/pitch-requests', icon: 'inbox' },
    { label: 'Appointments', route: '/investor/appointments', icon: 'calendar' },
    { label: 'Investment Portfolio', route: '/investor/portfolio', icon: 'pie-chart' },
    { label: 'Help & Support', route: '/investor/support', icon: 'help-circle' },
    { label: 'Logout', isAction: true, actionName: 'logout', icon: 'log-out' }
  ]
};
