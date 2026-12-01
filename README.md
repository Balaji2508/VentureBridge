# VentureBridge – Startup Networking & Opportunity Marketplace

> **"Where Startups Meet Capital, Customers and Growth."**

VentureBridge connects Indian startup founders with accredited investors, enterprise procurement customers, and ecosystem partners across four role-based portals.

---

## 🛠 Technology Stack

### Frontend
- **Framework**: Angular + TypeScript (`frontend/`)
- **Styling**: Bootstrap 5 + Custom SCSS Design System (Light & Dark Themes)
- **Communication**: Angular `HttpClient` with JWT interceptors + WebSocket/STOMP (`SockJS`)

### Backend
- **Framework**: Java 21 + Spring Boot 3.4.2 (`backend/`)
- **Security**: Spring Security + Stateless JWT Authentication + BCrypt Password Hashing
- **Data & Migrations**: Spring Data JPA + Hibernate + Flyway (`backend/src/main/resources/db/migration/V1`–`V9`)
- **Database**: Supabase PostgreSQL
- **Confidential Storage**: Supabase Storage private bucket (`venturebridge-pitch-decks`)
- **Email Delivery**: Resend HTTPS API (port `443`, recommended for Render) with local SMTP fallback (`Spring Mail`)
- **Payments**: Razorpay Checkout + Server-to-Server Webhook (`HMAC SHA-256`)
- **API Docs**: OpenAPI 3.0 / Swagger UI (`/swagger-ui.html`)

---

## 🚀 Local Development Setup

### Prerequisites
- **Java**: JDK 21+
- **Maven**: 3.9+
- **Node.js**: v20+ & npm
- **Database**: Supabase PostgreSQL (configured in root `.env`, copied from `.env.example`)

### 1. Environment File
Copy `.env.example` to `.env` in the repository root and populate your local credentials:
```bash
cp .env.example .env
```

### 2. Backend Setup & Run
```bash
cd backend
mvn clean package -DskipTests
mvn spring-boot:run
```
- API Server: `http://localhost:8080`
- Health Check: `http://localhost:8080/health` (or `/api/v1/health`)
- Swagger UI: `http://localhost:8080/swagger-ui.html`

### 3. Frontend Setup & Run
```bash
cd frontend
npm install
npm start
```
- Angular Portal: `http://localhost:4200`

---

## ☁️ Render Deployment Guide (Native Java — Free Plan)

Deploy the backend directly with Render's **Native Java** runtime (no Docker required).

### Render Web Service Settings
| Setting | Value |
| :--- | :--- |
| **Root Directory** | `backend` |
| **Language / Runtime** | `Java` (`backend/system.properties` pins `java.runtime.version=21`) |
| **Build Command** | `mvn clean package -DskipTests` |
| **Start Command** | `java -XX:MaxRAMPercentage=75.0 -Dserver.port=$PORT -jar target/venturebridge-backend-1.0.0.jar` |
| **Health Check Path** | `/health` |
| **Region** | `Singapore` (lowest latency to Supabase South Asia / India) |

> [!NOTE]
> Spring Boot reads `server.port: ${PORT:${SERVER_PORT:8080}}`, so Render's injected `PORT` is used automatically.

### Required Render Environment Variables
Configure these in **Render Dashboard → Environment** (never commit real secrets to Git):

| Variable | Description / Example |
| :--- | :--- |
| `SUPABASE_DB_URL` | `jdbc:postgresql://<supabase-host>:5432/postgres?sslmode=require` |
| `SUPABASE_DB_USER` | Supabase PostgreSQL username |
| `SUPABASE_DB_PASSWORD` | Supabase PostgreSQL password |
| `JWT_SECRET` | Base64-encoded 256-bit+ signing key |
| `CORS_ALLOWED_ORIGINS` | Comma-separated frontend URLs (e.g. `https://your-app.vercel.app,https://*.vercel.app`) |
| `RESEND_API_KEY` | Resend HTTPS API key (port `443`; Render Free Plan blocks outbound SMTP ports `25/465/587`) |
| `RESEND_FROM_EMAIL` | Verified Resend sender (e.g. `VentureBridge <noreply@yourdomain.com>`) |
| `SUPABASE_URL` | `https://<project-ref>.supabase.co` (for private pitch deck storage) |
| `SUPABASE_SERVICE_ROLE_KEY` | Backend-only Supabase service role key (never exposed to Angular) |
| `SUPABASE_PITCH_DECK_BUCKET` | `venturebridge-pitch-decks` |
| `REQUIRE_PERSISTENT_STORAGE` | `true` (prevents fallback to ephemeral local disk in production) |
| `RAZORPAY_KEY_ID` | Razorpay key ID |
| `RAZORPAY_KEY_SECRET` | Razorpay key secret |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook signing secret (`/api/v1/payments/webhook`) |
| `ADMIN_EMAIL` | Initial SuperAdmin email |
| `ADMIN_PASSWORD` | Initial SuperAdmin password |
| `ADMIN_NAME` | `VentureBridge SuperAdmin` |

---

## 📁 Repository Structure

```text
VentureBridge/
├── .env.example                 # Safe environment variable template
├── .gitignore                   # Excludes .env, build artifacts, uploads, IDE metadata
├── README.md
├── backend/
│   ├── pom.xml                  # Maven configuration (Java 21, Spring Boot 3.4.2)
│   ├── system.properties        # Java 21 runtime pin for Render Native Java
│   └── src/main/
│       ├── java/com/venturebridge/
│       │   ├── common/          # ApiResponse, HealthController, GlobalExceptionHandler
│       │   ├── config/          # WebMvcConfig, WebSocketConfig, DatabaseSeeder
│       │   ├── security/        # SecurityConfig, JwtTokenProvider, JwtAuthenticationFilter
│       │   └── modules/         # auth, user, founder, investor, customer, startup, product,
│       │                        # appointment, messaging, subscription, payment, verification, admin, file
│       └── resources/
│           ├── application.yml  # Env-driven Spring Boot config
│           └── db/migration/    # Flyway SQL migrations (V1–V9)
└── frontend/                    # Angular standalone SPA
```

---

## 🛡️ License
Proprietary platform built for VentureBridge. All rights reserved.
