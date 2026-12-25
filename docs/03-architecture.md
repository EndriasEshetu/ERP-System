# 03 - System Architecture

## 1. Architectural Style

**Status:** `Implemented` (Foundation) / `Partial` (Module Enforcement)

ERP-System is a **Modular Monolith** deployed as a single backend API (`apps/api`) and a single-page web frontend (`apps/web`) inside an npm-workspaces monorepo. Business capabilities are separated into domain modules under `apps/api/src/modules/*` and `apps/web/src/modules/*`, sharing TypeScript contracts via `packages/shared`. This approach is simpler for a two-developer team than microservices while preserving clear module boundaries for future extraction if needed.

| Layer              | Responsibility                                 | Main Technologies / Concerns                            |
| :----------------- | :--------------------------------------------- | :------------------------------------------------------ |
| **Presentation**   | What users see and interact with               | React 18, TypeScript, Tailwind CSS, approved UI designs |
| **Application**    | APIs, business rules, workflows, authorization | Node.js, Express, TypeScript                            |
| **Data**           | Business records, relationships, consistency   | PostgreSQL 16, Prisma ORM                               |
| **Infrastructure** | Deployment, security, backups, monitoring      | Docker, hosting, CI/CD, secrets, observability          |

## 2. Monorepo Layout

```text
ERP-System/
├── apps/
│   ├── api/                  # Express + Prisma + PostgreSQL backend (@erp/api) [Implemented]
│   │   ├── prisma/           # schema.prisma [Implemented]; migrations/ [Proposed - Missing]
│   │   └── src/
│   │       ├── config/       # env.config.ts [Implemented]
│   │       ├── database/     # prisma.service.ts [Implemented]
│   │       ├── middleware/   # authenticate, requireAuth, tenantContext, errorHandler, requestLogger [Implemented/Partial]
│   │       ├── modules/      # auth, categories, uom, products, warehouses, inventory, suppliers, purchases, notifications, dashboard, health [Implemented]
│   │       │                 # organizations, users, roles, crm, sales [Proposed - .gitkeep only]
│   │       │                 # purchase-requests, audit-logs [Proposed - Missing]
│   │       └── shared/       # app-error.ts [Implemented]
│   └── web/                  # React 18 + Vite + Tailwind frontend (@erp/web) [Implemented]
│       └── src/
│           ├── context/      # AuthContext.tsx [Implemented]
│           ├── routes/       # ProtectedRoute.tsx [Implemented]
│           ├── services/     # auth.service.ts, catalog.service.ts, operations.service.ts [Implemented/Partial]
│           └── modules/      # auth, dashboard, products, inventory, procurement [Implemented/Unapproved UI]
│                             # organizations, users, crm, sales [Proposed - .gitkeep only]
├── packages/
│   ├── shared/               # Shared DTOs, API envelopes, HTTP_STATUS (@erp/shared) [Implemented]
│   └── config/               # Shared tsconfig bases (@erp/config) [Implemented]
├── docs/                     # Architecture, workflow, and onboarding docs [Implemented]
├── docker-compose.yml        # Local PostgreSQL 16 [Implemented]
└── package.json              # Root npm workspaces [Implemented]
```

## 3. High-Level System Diagram

```mermaid
flowchart TD
    Browser["Web Browser (React 18 + Vite)"] -->|HTTP + Session Cookie| API["Express API (/api/v1)"]

    subgraph Backend["apps/api (Modular Monolith)"]
        MW["Middleware Pipeline (Helmet, CORS, Authenticate, RequireAuth, TenantContext, RBAC)"]
        API --> MW
        MW --> Core["Platform Modules (Auth, Organizations, Users, Roles, Audit)"]
        MW --> Ops["Business Modules (CRM, Sales, Catalog, Inventory, PR, PO/GRN, Notifications, Dashboard)"]
        Core --> Prisma["Prisma ORM"]
        Ops --> Prisma
    end

    Prisma --> DB[("PostgreSQL 16")]
```

## 4. Request Lifecycle Diagram

```mermaid
sequenceDiagram
    participant C as Client (apps/web)
    participant A as authenticate middleware
    participant R as requireAuth middleware
    participant T as tenantContext middleware
    participant P as requirePermission (Proposed)
    participant H as Module Controller & Service
    participant DB as PostgreSQL

    C->>A: Request + HTTP-only cookie
    A->>DB: Validate Session tokenHash
    DB-->>A: User + Session
    A->>R: req.user attached
    R-->>C: 401 if !req.user (Proposed for all business routes)
    R->>T: Authenticated request
    T->>DB: Verify OrganizationMember by userId (Proposed)
    DB-->>T: organizationId
    T->>P: req.organizationId attached
    P-->>C: 403 if missing permission (Proposed)
    P->>H: Authorized request
    H->>DB: Tenant-scoped query/transaction
    DB-->>H: Result
    H-->>C: Standard ApiResponse envelope
```

## 5. Current Architectural & Structural Gaps (`Partial`)

| Area                      | Target Architecture                                                          | Current Repository State                                                                                                                    |
| :------------------------ | :--------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------ |
| API internal layers       | Structured `core/`, `infrastructure/`, `middleware/`, `modules/` layers      | `src/config/`, `src/database/`, `src/middleware/`, `src/modules/`, `src/shared/` exist (`core/` and `infrastructure/` do not).              |
| Shared validation         | Reusable Zod validation definitions (`packages/validation` or shared module) | `packages/validation` does not exist; Zod schemas live only in `apps/api/src/modules/auth/auth.validation.ts`.                              |
| Deployment & infra        | Deployment and Docker configs under `/infrastructure`                        | `/infrastructure` directory does not exist; only root `docker-compose.yml` exists.                                                          |
| Cross-module stock writes | Inventory owns all `StockLevel` and `StockMovement` mutations                | `purchase.service.ts` directly writes to `StockLevel` and `StockMovement` inside its own transaction instead of calling `inventoryService`. |
