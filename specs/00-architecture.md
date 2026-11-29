# Architecture Specification - AgendaPro

## 1. Overview and System Goals
**AgendaPro** is a modern, high-concurrency scheduling and appointment management platform designed for service professionals (clinics, salons, consulting, etc.). The solution follows **Spec-Driven Development (SDD)** with strict separation of concerns, transactional atomicity, and high-performance execution.

### Key Tenets
- **Atomicity and Concurrency**: Zero double-booking tolerance via PostgreSQL transactional advisory locks.
- **Timezone Integrity**: Universal storage in UTC (`timestamptz`); domain calculations and presentation pinned to `America/Sao_Paulo`.
- **Developer & User Experience**: 1-click demo access, reactive frontend UI, clean domain layer, idempotent seeds.
- **Language Conventions**:
  - Application code, database schema, SQL queries, logging, and JSON API contracts are in **English**.
  - User Interface (labels, texts, toasts, validations) and documentation/README are in **Brazilian Portuguese (pt-BR)**.

---

## 2. Technology Stack

### 2.1 Backend
- **Runtime**: Go 1.23+
- **HTTP Router**: `github.com/go-chi/chi/v5` + standard middleware (`cors`, `logger`, `recoverer`, `realip`)
- **Database Driver**: `github.com/jackc/pgx/v5` with `pgxpool` for connection pooling
- **Authentication**: `github.com/golang-jwt/jwt/v5` (stateless HMAC-SHA256 JWT tokens)
- **Migrations**: `github.com/golang-migrate/migrate/v4` (declarative, reversible `.sql` migrations)
- **Testing**: `github.com/stretchr/testify` (`assert`, `require`, suite mocks)

### 2.2 Database
- **Engine**: PostgreSQL 16
- **Timezone**: All timestamp columns stored as `timestamptz` in UTC.
- **Locks & Concurrency**: Native PostgreSQL transaction advisory locks (`pg_advisory_xact_lock`) for slot booking isolation.

### 2.3 Frontend
- **Framework**: Angular 21
- **Architecture**: Standalone Components, Signals (`signal`, `computed`, `effect`), Inject-based DI, Zoneless-ready.
- **UI & Layout**: PrimeNG v18+, PrimeFlex, PrimeIcons, SCSS styling.
- **Target Experience**: Mobile-first responsive web application for public booking and desktop/tablet dashboard for administrative operations.

### 2.4 DevOps & Infrastructure
- **Containerization**: `docker-compose.yml` defining services:
  - `postgres`: PostgreSQL 16 Alpine with initialized volume and healthcheck.
  - `backend`: Go multi-stage build, automated migration and idempotent seed on startup.
  - `frontend`: Angular production build served via Nginx or Angular dev server with proxy to backend.
- **Networking**: Internal bridge network `agendapro-net`.

---

## 3. Repository and Project Structure

The project follows a pragmatic Clean/Hexagonal Go layout:

```
├── cmd/
│   └── api/
│       └── main.go                  # Bootstrap, config loading, DI, server lifecycle
├── internal/
│   ├── config/                      # Environment variables and configuration structs
│   ├── domain/                      # Core domain entities, types, and business errors
│   │   ├── appointment.go
│   │   ├── customer.go
│   │   ├── errors.go
│   │   ├── service.go
│   │   ├── user.go
│   │   └── working_hours.go
│   ├── service/                     # Application services (use cases and business rules)
│   │   ├── appointment_service.go
│   │   ├── auth_service.go
│   │   ├── availability_service.go
│   │   ├── customer_service.go
│   │   ├── dashboard_service.go
│   │   └── service_service.go
│   ├── repository/
│   │   └── postgres/                # PostgreSQL persistence via pgxpool
│   │       ├── appointment_repo.go
│   │       ├── customer_repo.go
│   │       ├── service_repo.go
│   │       ├── tx_manager.go
│   │       ├── user_repo.go
│   │       └── working_hours_repo.go
│   └── http/                        # HTTP transport layer
│       ├── handler/                 # Controllers/handlers grouping by resource
│       │   ├── admin_appointment.go
│       │   ├── admin_customer.go
│       │   ├── admin_dashboard.go
│       │   ├── admin_service.go
│       │   ├── auth.go
│       │   └── public.go
│       ├── middleware/              # JWT auth, role validation, rate-limiting, CORS
│       └── router.go                # Chi route setup
├── migrations/                      # SQL migration files (schema definition)
├── seed/                            # Idempotent demo database seeder
├── frontend/                        # Angular 21 application
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/                # Auth guards, HTTP interceptors, API services
│   │   │   ├── models/              # TypeScript interfaces matching backend DTOs
│   │   │   ├── pages/               # Standalone routed pages (booking, login, admin)
│   │   │   └── shared/              # Reusable UI components, pipes, directives
├── specs/                           # SDD documentation (this folder)
├── docker-compose.yml
├── Makefile
└── README.md
```

---

## 4. Environment and Runtime Configuration

The application reads configurations from environment variables (with sensible defaults for local development):

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | HTTP server port | `8080` |
| `ENV` | Application environment (`development`, `production`) | `development` |
| `DATABASE_URL` | PostgreSQL connection string | `postgres://postgres:postgres@postgres:5432/agendapro?sslmode=disable` |
| `JWT_SECRET` | Secret key for signing JWT tokens | `agenda-pro-super-secret-jwt-key-2026` |
| `JWT_EXPIRATION_HOURS` | Token validity duration | `24` |
| `BUSINESS_TIMEZONE` | Timezone for business logic and slot computation | `America/Sao_Paulo` |
| `CORS_ALLOWED_ORIGINS`| Allowed origins for CORS | `http://localhost:4200,http://127.0.0.1:4200` |

---

## 5. Startup & Seed Flow
1. **Container Start**: PostgreSQL starts and runs healthcheck on port `5432`.
2. **Migrations**: Backend invokes `golang-migrate` running all unapplied migrations from `/migrations`.
3. **Idempotent Seeder**: Seeder checks if admin user `admin@demo.com` exists. If missing or incomplete, runs SQL seed using `ON CONFLICT DO NOTHING`.
4. **Server Listen**: Chi router binds to port `8080`, logging route tree and readiness probe.
