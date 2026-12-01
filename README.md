# VentureBridge – Startup Networking & Opportunity Marketplace

> **"Where Startups Meet Capital, Customers and Growth."**

VentureBridge is a complete, enterprise-grade startup networking platform that connects startup founders with accredited venture investors, potential enterprise customers, and ecosystem business partners.

---

## 🌟 Key Platform Capabilities

1. **Founder Portal**:
   - Multi-venture management (logos, pitch decks, traction, metrics, valuations).
   - Investor discovery with stage, industry, and ticket size filtering.
   - Interactive Pitch & Due Diligence appointment calendar.
   - Enterprise RFP & Customer demo inquiry tracker.
   - Subscription tier management (Starter, Growth, Unicorn tiers) & payment processing.
   - Real-time deal messaging.

2. **Investor Portal**:
   - Institutional fund thesis & check size management ($50K to $2M+).
   - Deal discovery pipeline with industry and funding stage multi-filters.
   - Watchlist & deal room bookmarking.
   - Direct founder meeting invitations with calendar synchronization.
   - Encrypted founder messaging.

3. **Customer / Enterprise Partner Portal**:
   - Emerging B2B product showcase & software solutions discovery.
   - Live demo request scheduling & custom RFP quote inquiries.
   - Saved solutions bookmarking.
   - Enterprise procurement buyer profile.

4. **Admin Command Center**:
   - Platform ecosystem overview (Total Users, Startups, Appointments, Platform GMV).
   - User governance (Role assignment, verification badges, account suspensions).
   - Startup verification & moderation workflow (approve badges, featured placement).
   - Subscription & billing oversight.

---

## 🛠 Technology Stack

### Frontend
- **Framework**: React 19 + TypeScript + Vite
- **Styling**: Bootstrap 5 + Custom CSS3 Design System
- **Icons**: Lucide React
- **Animations**: Framer Motion
- **State Management**: Zustand
- **HTTP Client**: Axios with JWT interceptors & token persistence
- **Theme**: Luxury International Light Theme (Warm White `#FFFFFF`, Ivory `#F8F6F1`, Midnight Navy `#101D36`, Champagne Gold `#C58A28`)

### Backend
- **Framework**: Java 21 + Spring Boot 3.4.2
- **Security**: Spring Security + JWT Authentication + BCrypt Password Encryption
- **Data Persistence**: Spring Data JPA + Hibernate ORM
- **Database Migrations**: Flyway (23 structured relational tables)
- **Real-Time Communication**: WebSocket / STOMP broker
- **Email Service**: Spring Mail + Google SMTP TLS integration
- **Documentation**: OpenAPI 3.0 / Swagger UI (`/swagger-ui/index.html`)

### Database
- **Engine**: MySQL 8.0 on `localhost:3306`
- **Database Name**: `venturebridge`

---

## 🚀 Getting Started

### 1. Prerequisites
- **Java**: JDK 21+
- **Node.js**: v18+ & npm
- **Maven**: 3.9+
- **MySQL**: 8.0 running on port 3306 with database `venturebridge`

### 2. Backend Setup & Run
```bash
cd backend
# Database schema and seed data are applied automatically by Flyway
mvn clean test-compile
mvn spring-boot:run
```
The backend API server will start at: `http://localhost:8080`
Swagger API documentation: `http://localhost:8080/swagger-ui/index.html`

### 3. Frontend Setup & Run
```bash
cd frontend
npm install
npm run dev -- --port 5173 --host
```
The frontend portal will open at: `http://localhost:5173`

---

## 🔑 Environment Configuration & Initial Seeded Roles

Configure secrets via `.env` (see `.env.example`) before launching the backend. When seeding an empty database with `ADMIN_PASSWORD` and `DEMO_SEED_PASSWORD` configured, the following role emails can be initialized:

| Role | Email | Password Source | Primary Portal |
| :--- | :--- | :--- | :--- |
| **Super Admin** | `admin@venturebridge.com` | `ADMIN_PASSWORD` env var | `/admin/dashboard` |
| **Founder** | `founder@venturebridge.com` | `DEMO_SEED_PASSWORD` env var | `/founder/dashboard` |
| **Investor** | `investor@venturebridge.com` | `DEMO_SEED_PASSWORD` env var | `/investor/dashboard` |
| **Customer** | `customer@venturebridge.com` | `DEMO_SEED_PASSWORD` env var | `/customer/dashboard` |

---

## 📁 Repository Structure

```
VentureBridge/
├── backend/
│   ├── src/main/java/com/venturebridge/
│   │   ├── config/              # SecurityConfig, WebMvcConfig, WebSocketConfig, DatabaseSeeder
│   │   ├── common/              # ApiResponse, PagedResponse, GlobalExceptionHandler, DateAudit
│   │   ├── security/            # JwtTokenProvider, JwtAuthenticationFilter, UserPrincipal
│   │   └── modules/
│   │       ├── auth/            # AuthController, AuthService, Login/Register DTOs
│   │       ├── user/            # User, Role, UserRepository
│   │       ├── founder/         # FounderController, FounderProfile
│   │       ├── investor/        # InvestorController, InvestorProfile
│   │       ├── customer/        # CustomerController, CustomerProfile, Enquiry
│   │       ├── startup/         # StartupController, StartupService, StartupDto, Category
│   │       ├── product/         # ProductController, ProductService, Product
│   │       ├── appointment/     # AppointmentController, AppointmentService, Appointment
│   │       ├── messaging/       # MessageController, MessageService, ChatMessage
│   │       ├── subscription/    # SubscriptionController, Plan, Subscription
│   │       ├── payment/         # PaymentController, PaymentTransaction
│   │       ├── verification/    # VerificationRequestController, VerificationRequest
│   │       ├── admin/           # AdminController, AdminService, AdminStatsDto
│   │       └── file/            # FileController, FileMetadata
│   └── src/main/resources/
│       ├── application.yml      # DB, JWT, Mail, File limits, Open-in-view configuration
│       └── db/migration/        # V1 (Schema) and V2 (Seed data) Flyway SQL scripts
└── frontend/
    ├── src/
    │   ├── layouts/             # DashboardLayout (Role-adaptive sidebar & header)
    │   ├── store/               # authStore (Zustand JWT auth store)
    │   ├── services/            # api.ts (Central Axios instance with Bearer interceptor)
    │   ├── routes/              # AppRoutes.tsx (Role-protected route system)
    │   ├── pages/
    │   │   ├── auth/            # LoginPage.tsx, RegisterPage.tsx
    │   │   ├── founder/         # Dashboard, Startups, Create, Investors, Appointments, Inquiries, Messages, Subscription, Profile
    │   │   ├── investor/        # Dashboard, Discover, Watchlist, Calendar, Profile
    │   │   ├── customer/        # Dashboard, Products, Saved, Inquiries, Profile
    │   │   └── admin/           # Dashboard, User Governance, Verifications
    │   └── features/landing/    # LandingPage, HeroSection, RoleCards, Stats, FeaturedStartups
```

---

## 🛡️ License
Proprietary platform built for VentureBridge. All rights reserved.
