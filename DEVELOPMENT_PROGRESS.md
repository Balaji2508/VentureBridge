# VentureBridge – Architecture & Development Progress

**Tagline:** Where Startups Meet Capital, Customers and Growth.
**Tech Stack:** Java 21, Spring Boot 3.4.2, MySQL 8, Pure Angular 22.x (Standalone), Bootstrap 5, SCSS, RxJS, Angular Signals, Razorpay (INR), WebSocket STOMP.

## Platform Features & Implementation Status

### 1. Frontend Migration
- [x] Complete React frontend removal. Zero React dependencies in package.json and repository.
- [x] Pure Angular 22.x Standalone Architecture (`src/app/core`, `src/app/features`, `src/app/shared`).
- [x] Signals-based reactive state (`AuthService`, `NotificationService`, `StartupService`).
- [x] Functional `authGuard` and `roleGuard` protecting all dashboards.
- [x] `jwtInterceptor` injecting Bearer token on all `/api/v1/` endpoints.
- [x] Luxury Light Theme (Midnight Navy `#101D36`, Gold `#C58A28`, Soft Ivory `#F8F6F1`, White `#FFFFFF`).

### 2. Authentication & Roles
- [x] Visible Login and Get Started buttons in navbar and hero.
- [x] Public registration supporting `FOUNDER`, `INVESTOR`, `CUSTOMER` roles.
- [x] Public `ADMIN` registration strictly prohibited.
- [x] Demo one-click credentials for all 4 roles.

### 3. Indian Statutory Startup Verification
- [x] Captures Entity Type, MCA CIN / LLPIN, Company PAN (10 chars), DPIIT Recognition Number, Incorporation Date, Address.
- [x] Verification statuses: `NOT_SUBMITTED`, `PENDING`, `UNDER_REVIEW`, `VERIFIED`, `REJECTED`, `RESUBMISSION_REQUIRED`.
- [x] Gating: Only `VERIFIED` startups appear in public search and investor discovery.
- [x] Admin Statutory Verification Desk (`/admin/verifications`) with review modal and notes.

### 4. Notifications
- [x] Persistent MySQL storage with Spring Boot REST endpoints.
- [x] STOMP WebSocket broadcast to `/topic/notifications/{userId}`.
- [x] In-app notification center bell with unread badge, timestamps, mark as read, delete.

### 5. Financials
- [x] Indian Rupee (₹ INR) native formatting with Indian comma separator.
- [x] 18% GST calculation on founder subscriptions.
- [x] Razorpay Checkout integration in paise.
- [x] Printable GST tax invoice receipt.
