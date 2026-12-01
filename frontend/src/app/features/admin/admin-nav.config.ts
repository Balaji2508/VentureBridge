import { RoleNavConfig } from '../../shared/components/sidebar/nav.models';

export const ADMIN_NAV_CONFIG: RoleNavConfig = {
  role: 'ADMIN',
  roleLabel: 'ADMIN CONSOLE',
  roleBadgeText: 'SUPERADMIN',
  badgeColor: '#3B82F6',
  badgeBg: 'rgba(59, 130, 246, 0.12)',
  items: [
    { label: 'Dashboard Overview', route: '/admin/dashboard', icon: 'layout-dashboard' },
    { label: 'User Management', route: '/admin/users', icon: 'users' },
    {
      label: 'Management',
      icon: 'layers',
      children: [
        { label: 'Founder Management', route: '/admin/founders', icon: 'briefcase' },
        { label: 'Investor Management', route: '/admin/investors', icon: 'dollar-sign' },
        { label: 'Customer Management', route: '/admin/customers', icon: 'building-2' },
        { label: 'Startup Management', route: '/admin/startups', icon: 'store' },
        {
          label: 'Startup Verification Requests',
          route: '/admin/verifications',
          icon: 'file-check-2'
        },
        { label: 'Product Management', route: '/admin/products', icon: 'layers' },
        { label: 'Appointment Management', route: '/admin/appointments', icon: 'calendar-days' },
        { label: 'Categories Management', route: '/admin/categories', icon: 'tag' }
      ]
    },
    { label: 'Subscription Management', route: '/admin/subscriptions', icon: 'badge-percent' },
    { label: 'Payment Management', route: '/admin/payments', icon: 'banknote' },
    { label: 'Reports & Complaints', route: '/admin/reports', icon: 'alert-triangle' },
    { label: 'Platform Analytics', route: '/admin/analytics', icon: 'bar-chart-3' },
    { label: 'Settings', route: '/admin/settings', icon: 'settings' },
    { label: 'Logout', isAction: true, actionName: 'logout', icon: 'log-out' }
  ]
};
