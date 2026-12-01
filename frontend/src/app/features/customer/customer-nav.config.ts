import { RoleNavConfig } from '../../shared/components/sidebar/nav.models';

export const CUSTOMER_NAV_CONFIG: RoleNavConfig = {
  role: 'CUSTOMER',
  roleLabel: 'CUSTOMER PORTAL',
  roleBadgeText: 'CUSTOMER',
  badgeColor: '#F59E0B',
  badgeBg: 'rgba(245, 158, 11, 0.12)',
  items: [
    { label: 'Dashboard', route: '/customer/dashboard', icon: 'layout-dashboard' },
    { label: 'Explore Startups', route: '/customer/startups', icon: 'rocket' },
    { label: 'Discover Products', route: '/customer/products', icon: 'package' },
    { label: 'My Enquiries', route: '/customer/enquiries', icon: 'mail' },
    { label: 'Appointments & Demos', route: '/customer/demos', icon: 'video' },
    { label: 'Help & Support', route: '/customer/support', icon: 'help-circle' },
    { label: 'Logout', isAction: true, actionName: 'logout', icon: 'log-out' }
  ]
};
