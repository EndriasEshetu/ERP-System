# 10 - Development Workflow

This document merges and supersedes the legacy onboarding guide in [DEVELOPMENT.md](./DEVELOPMENT.md).

## 1. Prerequisites (`Implemented`)

- **Node.js:** `v20.0.0` or higher (LTS `v22.x` recommended)
- **npm:** `v10.0.0` or higher
- **Docker Desktop:** With Docker Compose enabled
- **Git:** Configured with GitHub access

## 2. Local Setup (`Implemented`)

1. **Clone & enter repository:**
   ```bash
   git clone https://github.com/EndriasEshetu/ERP-System.git
   cd ERP-System
   ```
2. **Configure environment variables:**
   Copy `.env.example` to `.env` (works out-of-the-box for local Docker Postgres):
   ```powershell
   Copy-Item .env.example .env
   ```
3. **Install dependencies across all workspaces:**
   ```bash
   npm install
   ```
4. **Start PostgreSQL 16 container:**
   ```bash
   npm run db:up
   ```
5. **Generate Prisma client & apply migrations:**
   ```bash
   npx prisma generate --schema=apps/api/prisma/schema.prisma
   npx prisma migrate dev --schema=apps/api/prisma/schema.prisma
   ```
   _(Note: `apps/api/prisma/migrations/` does not exist yet; creating the initial migration is a Priority #1 task.)_
6. **Start API + Web dev servers:**
   ```bash
   npm run dev
   ```
   - Web: `http://localhost:5173`
   - API: `http://localhost:5000/api/v1`
   - Health: `http://localhost:5000/api/v1/health`

## 3. Command Reference (`Implemented`)

| Command                                   | Description                                          |
| :---------------------------------------- | :--------------------------------------------------- |
| `npm run dev`                             | Run API (`tsx watch`) and Web (`vite`) concurrently  |
| `npm run dev:api`                         | Run backend API only                                 |
| `npm run dev:web`                         | Run frontend web app only                            |
| `npm run typecheck`                       | Run TypeScript strict checking across all workspaces |
| `npm run build`                           | Build all packages and apps                          |
| `npm run format` / `npm run format:check` | Format or check formatting with Prettier             |
| `npm run db:up` / `db:down` / `db:logs`   | Manage local PostgreSQL 16 container                 |

## 4. Git Workflow & Pull Requests (`Proposed` — Decision #8)

- **Branches:**
  - `main` — active integration and release branch (protected; PRs required, no direct pushes).
  - `feature/<module>-<short-description>` — new features (e.g., `feature/crm-customers`).
  - `fix/<module>-<short-description>` — bug fixes (e.g., `fix/inventory-stock-calc`).
  - `docs/<short-description>` — documentation updates.
- **Process:** Branch off `main`, implement vertical slice, run `npm run typecheck`, `npm run format:check`, and tests, then open a Pull Request into `main` using [pull_request_template.md](../.github/pull_request_template.md).
- **Commit Prefixes:** `feat:`, `fix:`, `docs:`, `refactor:`, `test:`, `chore:`.

## 5. Code Review Checklist

Before approving a PR, verify:

- Every business route uses `requireAuth` and `requirePermission` (once RBAC lands).
- Every database query/mutation filters by `organizationId` from verified `req.organizationId`.
- Multi-record state changes use `prisma.$transaction`.
- Request inputs use Zod validation and errors flow through `next(error)`.
- No cross-module direct table writes (use exported service contracts).

## 6. Testing Strategy (`Proposed` — Not Yet Configured)

No test runner is installed yet. Target setup:

- **Unit & Integration Tests (Vitest + Supertest):** Test service business rules (stock reservation, PO state machine, over-receiving blocks, PR→PO conversion), tenant isolation (cross-org access returns 403/404), and RBAC enforcement.
- **CI (GitHub Actions):** Run `typecheck`, `format:check`, `build`, and tests on every PR to `main`.
