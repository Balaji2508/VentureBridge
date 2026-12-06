import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { authGuard } from './core/guards/auth.guard';
import { roleGuard } from './core/guards/role.guard';

export const routes: Routes = [
  // Public Routes wrapped in PublicLayoutComponent
  {
    path: '',
    loadComponent: () => import('./features/public/layout/public-layout.component').then(m => m.PublicLayoutComponent),
    children: [
      {
        path: '',
        loadComponent: () => import('./features/public/landing/landing.component').then(m => m.LandingComponent)
      },
      {
        path: 'login',
        loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
      },
      {
        path: 'founder/login',
        data: { roleHint: 'founder' },
        loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
      },
      {
        path: 'investor/login',
        data: { roleHint: 'investor' },
        loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
      },
      {
        path: 'customer/login',
        data: { roleHint: 'customer' },
        loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
      },
      {
        path: 'admin/login',
        data: { roleHint: 'admin' },
        loadComponent: () => import('./features/auth/login/login.component').then(m => m.LoginComponent)
      },
      {
        path: 'register',
        loadComponent: () => import('./features/auth/register/register.component').then(m => m.RegisterComponent)
      },
      {
        path: 'forgot-password',
        loadComponent: () => import('./features/auth/forgot-password/forgot-password.component').then(m => m.ForgotPasswordComponent)
      },
      {
        path: 'explore-startups',
        loadComponent: () => import('./features/public/explore-startups/explore-startups.component').then(m => m.ExploreStartupsComponent)
      },
      {
        path: 'explore-products',
        loadComponent: () => import('./features/public/explore-products/explore-products.component').then(m => m.ExploreProductsComponent)
      },
      {
        path: 'pricing',
        loadComponent: () => import('./features/public/pricing/pricing.component').then(m => m.PricingComponent)
      },
      {
        path: 'how-it-works',
        loadComponent: () => import('./features/public/how-it-works/how-it-works.component').then(m => m.HowItWorksComponent)
      },
      {
        path: 'about',
        loadComponent: () => import('./features/public/about/about.component').then(m => m.AboutComponent)
      }
    ]
  },

  // Founder Dashboard with Dedicated Sidebar Layout
  {
    path: 'founder',
    canActivate: [authGuard, roleGuard],
    data: { role: 'FOUNDER' },
    loadComponent: () => import('./features/founder/layout/founder-layout.component').then(m => m.FounderLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/founder/founder-dashboard/founder-dashboard.component').then(m => m.FounderDashboardComponent)
      },
      {
        path: 'startups',
        loadComponent: () => import('./features/founder/pages/founder-startups.component').then(m => m.FounderStartupsComponent)
      },
      {
        path: 'products',
        loadComponent: () => import('./features/founder/pages/founder-products.component').then(m => m.FounderProductsComponent)
      },
      {
        path: 'investors',
        loadComponent: () => import('./features/founder/pages/founder-investors.component').then(m => m.FounderInvestorsComponent)
      },
      {
        path: 'fundraising',
        loadComponent: () => import('./features/founder/pages/founder-fundraising.component').then(m => m.FounderFundraisingComponent)
      },
      {
        path: 'ideas-meetings',
        loadComponent: () => import('./features/founder/pages/founder-ideas-meetings.component').then(m => m.FounderIdeasMeetingsComponent)
      },
      {
        path: 'pitch-deck',
        redirectTo: () => inject(Router).createUrlTree(['/founder/ideas-meetings'], { queryParams: { tab: 'ideas' } })
      },
      {
        path: 'pitch-desk',
        redirectTo: () => inject(Router).createUrlTree(['/founder/ideas-meetings'], { queryParams: { tab: 'ideas' } })
      },
      {
        path: 'appointments',
        redirectTo: () => inject(Router).createUrlTree(['/founder/ideas-meetings'], { queryParams: { tab: 'meetings' } })
      },
      {
        path: 'messages',
        redirectTo: 'ideas-meetings',
        pathMatch: 'full'
      },
      {
        path: 'notifications',
        loadComponent: () => import('./features/founder/pages/founder-notifications.component').then(m => m.FounderNotificationsComponent)
      },
      {
        path: 'verification',
        loadComponent: () => import('./features/founder/pages/founder-verification.component').then(m => m.FounderVerificationComponent)
      },
      {
        path: 'startup-verification/:startupId',
        loadComponent: () => import('./features/founder/pages/founder-verification-detail.component').then(m => m.FounderVerificationDetailComponent)
      },
      {
        path: 'verification/:startupId',
        loadComponent: () => import('./features/founder/pages/founder-verification-detail.component').then(m => m.FounderVerificationDetailComponent)
      },
      {
        path: 'subscription',
        loadComponent: () => import('./features/founder/pages/founder-subscription.component').then(m => m.FounderSubscriptionComponent)
      },
      {
        path: 'payments',
        loadComponent: () => import('./features/founder/pages/founder-payments.component').then(m => m.FounderPaymentsComponent)
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/founder/pages/founder-profile.component').then(m => m.FounderProfileComponent)
      },
      {
        path: 'support',
        loadComponent: () => import('./features/founder/pages/founder-support.component').then(m => m.FounderSupportComponent)
      }
    ]
  },

  // Investor Dashboard with Dedicated Sidebar Layout
  {
    path: 'investor',
    canActivate: [authGuard, roleGuard],
    data: { role: 'INVESTOR' },
    loadComponent: () => import('./features/investor/layout/investor-layout.component').then(m => m.InvestorLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/investor/investor-dashboard/investor-dashboard.component').then(m => m.InvestorDashboardComponent)
      },
      {
        path: 'explore',
        loadComponent: () => import('./features/investor/pages/investor-explore.component').then(m => m.InvestorExploreComponent)
      },
      {
        path: 'verified',
        redirectTo: () => inject(Router).createUrlTree(['/investor/explore'], { queryParams: { verified: 'true' } })
      },
      {
        path: 'saved',
        redirectTo: () => inject(Router).createUrlTree(['/investor/explore'], { queryParams: { tab: 'saved' } })
      },
      {
        path: 'interests',
        redirectTo: () => inject(Router).createUrlTree(['/investor/portfolio'], { queryParams: { tab: 'interests' } })
      },
      {
        path: 'ideas/:id',
        loadComponent: () => import('./features/investor/pages/investor-idea-detail.component').then(m => m.InvestorIdeaDetailComponent)
      },
      {
        path: 'pitch-requests',
        redirectTo: 'meetings',
        pathMatch: 'full'
      },
      {
        path: 'appointments',
        redirectTo: 'meetings',
        pathMatch: 'full'
      },
      {
        path: 'meetings',
        loadComponent: () => import('./features/investor/pages/investor-appointments.component').then(m => m.InvestorAppointmentsComponent)
      },
      {
        path: 'messages',
        redirectTo: 'meetings',
        pathMatch: 'full'
      },
      {
        path: 'notifications',
        loadComponent: () => import('./features/investor/pages/investor-notifications.component').then(m => m.InvestorNotificationsComponent)
      },
      {
        path: 'portfolio',
        loadComponent: () => import('./features/investor/pages/investor-portfolio.component').then(m => m.InvestorPortfolioComponent)
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/investor/pages/investor-profile.component').then(m => m.InvestorProfileComponent)
      },
      {
        path: 'subscription',
        loadComponent: () => import('./features/investor/pages/investor-subscription.component').then(m => m.InvestorSubscriptionComponent)
      },
      {
        path: 'support',
        loadComponent: () => import('./features/investor/pages/investor-support.component').then(m => m.InvestorSupportComponent)
      }
    ]
  },

  // Customer Dashboard with Dedicated Sidebar Layout
  {
    path: 'customer',
    canActivate: [authGuard, roleGuard],
    data: { role: 'CUSTOMER' },
    loadComponent: () => import('./features/customer/layout/customer-layout.component').then(m => m.CustomerLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/customer/customer-dashboard/customer-dashboard.component').then(m => m.CustomerDashboardComponent)
      },
      {
        path: 'startups',
        loadComponent: () => import('./features/customer/pages/customer-startups.component').then(m => m.CustomerStartupsComponent)
      },
      {
        path: 'products',
        loadComponent: () => import('./features/customer/pages/customer-products.component').then(m => m.CustomerProductsComponent)
      },
      {
        path: 'saved-products',
        loadComponent: () => import('./features/customer/pages/customer-saved-products.component').then(m => m.CustomerSavedProductsComponent)
      },
      {
        path: 'enquiries',
        loadComponent: () => import('./features/customer/pages/customer-enquiries.component').then(m => m.CustomerEnquiriesComponent)
      },
      {
        path: 'demos',
        loadComponent: () => import('./features/customer/pages/customer-demos.component').then(m => m.CustomerDemosComponent)
      },
      {
        path: 'notifications',
        loadComponent: () => import('./features/customer/pages/customer-notifications.component').then(m => m.CustomerNotificationsComponent)
      },
      {
        path: 'recently-viewed',
        loadComponent: () => import('./features/customer/pages/customer-recently-viewed.component').then(m => m.CustomerRecentlyViewedComponent)
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/customer/pages/customer-profile.component').then(m => m.CustomerProfileComponent)
      },
      {
        path: 'subscription',
        loadComponent: () => import('./features/customer/pages/customer-subscription.component').then(m => m.CustomerSubscriptionComponent)
      },
      {
        path: 'support',
        loadComponent: () => import('./features/customer/pages/customer-support.component').then(m => m.CustomerSupportComponent)
      }
    ]
  },

  // Admin Dashboard with Dedicated Sidebar Layout
  {
    path: 'admin',
    canActivate: [authGuard, roleGuard],
    data: { role: 'ADMIN' },
    loadComponent: () => import('./features/admin/layout/admin-layout.component').then(m => m.AdminLayoutComponent),
    children: [
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
      {
        path: 'dashboard',
        loadComponent: () => import('./features/admin/admin-dashboard/admin-dashboard.component').then(m => m.AdminDashboardComponent)
      },
      {
        path: 'users',
        loadComponent: () => import('./features/admin/pages/admin-users.component').then(m => m.AdminUsersComponent)
      },
      {
        path: 'founders',
        redirectTo: () => inject(Router).createUrlTree(['/admin/users'], { queryParams: { tab: 'founders' } })
      },
      {
        path: 'investors',
        redirectTo: () => inject(Router).createUrlTree(['/admin/users'], { queryParams: { tab: 'investors' } })
      },
      {
        path: 'customers',
        redirectTo: () => inject(Router).createUrlTree(['/admin/users'], { queryParams: { tab: 'customers' } })
      },
      {
        path: 'startups',
        loadComponent: () => import('./features/admin/pages/admin-startups.component').then(m => m.AdminStartupsComponent)
      },
      {
        path: 'ideas',
        loadComponent: () => import('./features/admin/pages/admin-ideas.component').then(m => m.AdminIdeasComponent)
      },
      {
        path: 'verifications',
        loadComponent: () => import('./features/admin/admin-verifications/admin-verifications.component').then(m => m.AdminVerificationsComponent)
      },
      {
        path: 'products',
        loadComponent: () => import('./features/admin/pages/admin-products.component').then(m => m.AdminProductsComponent)
      },
      {
        path: 'appointments',
        loadComponent: () => import('./features/admin/pages/admin-appointments.component').then(m => m.AdminAppointmentsComponent)
      },
      {
        path: 'notifications',
        loadComponent: () => import('./features/admin/pages/admin-notifications.component').then(m => m.AdminNotificationsComponent)
      },
      {
        path: 'billing',
        loadComponent: () => import('./features/admin/pages/admin-billing.component').then(m => m.AdminBillingComponent)
      },
      {
        path: 'subscriptions',
        redirectTo: () => inject(Router).createUrlTree(['/admin/billing'], { queryParams: { tab: 'subscriptions' } })
      },
      {
        path: 'payments',
        redirectTo: () => inject(Router).createUrlTree(['/admin/billing'], { queryParams: { tab: 'payments' } })
      },
      {
        path: 'reports',
        loadComponent: () => import('./features/admin/pages/admin-reports.component').then(m => m.AdminReportsComponent)
      },
      {
        path: 'categories',
        loadComponent: () => import('./features/admin/pages/admin-categories.component').then(m => m.AdminCategoriesComponent)
      },
      {
        path: 'analytics',
        loadComponent: () => import('./features/admin/pages/admin-analytics.component').then(m => m.AdminAnalyticsComponent)
      },
      {
        path: 'profile',
        loadComponent: () => import('./features/admin/pages/admin-profile.component').then(m => m.AdminProfileComponent)
      },
      {
        path: 'settings',
        loadComponent: () => import('./features/admin/pages/admin-settings.component').then(m => m.AdminSettingsComponent)
      }
    ]
  },

  // Wildcard
  {
    path: '**',
    redirectTo: ''
  }
];
