# ERP System Documentation

Welcome to the engineering and architecture documentation for **ERP-System**, a multi-tenant, modular-monolith ERP platform for small and medium-sized businesses (SMBs) built by **Endrias** and **Kenenisa**.

> **Status Legend**
> Every capability, schema model, contract, and rule in these documents is tagged with one of:
> - **Implemented** — Built and present in the repository today.
> - **Partial** — Partially built or missing required security/validation/integration pieces.
> - **Proposed** — Agreed or designed target state not yet implemented in code.
> - **Undecided** — Open business or technical decision that must be resolved before implementation.

## Reading Order

1. [01 - Project Overview](./01-project-overview.md) — Vision, target market, commercial model, team ownership, and conflicts with root `README.md`.
2. [02 - MVP Scope](./02-mvp-scope.md) — In-scope MVP modules, current implementation status, and explicitly deferred modules.
3. [03 - Architecture](./03-architecture.md) — Monorepo layout, modular monolith structure, Mermaid diagrams, and gaps vs. the planning overview.
4. [04 - Module Boundaries](./04-module-boundaries.md) — Module ownership, allowed dependencies, and cross-module contracts (including Purchase Request → Purchase Order and Sales ↔ Inventory).
5. [05 - Database Design](./05-database-design.md) — Existing Prisma schema, proposed tables (`Organization`, `OrganizationMember`, RBAC, CRM, Sales, AuditLog, PurchaseRequest), and ER diagram.
6. [06 - Multi-Tenancy and RBAC](./06-multi-tenancy-and-rbac.md) — Tenant isolation rules, single-org-per-user membership model, authentication enforcement, and RBAC permission matrix.
7. [07 - API Conventions](./07-api-conventions.md) — Routing, response envelopes, validation, error handling, and current compliance gaps.
8. [08 - Business Workflows](./08-business-workflows.md) — Sales-to-Invoice and Purchase-to-Stock workflows, agreed rules, missing guards, and open questions.
9. [09 - UI Guidelines](./09-ui-guidelines.md) — Design-first policy, design brief, current unapproved screens, and MVP screen inventory.
10. [10 - Development Workflow](./10-development-workflow.md) — Local setup, Git branching (`feature/*` → `develop`), PR reviews, and testing strategy.
11. [11 - Roadmap and Tasks](./11-roadmap-and-tasks.md) — Prioritized build order for Endrias and Kenenisa, blocking dependencies, and done criteria.
12. [12 - Decisions and Open Questions](./12-decisions.md) — Architectural decisions log, rationale, and unresolved questions.

## Source & Legacy Documents

- Planning source: [ERP_System_Project_Overview.docx](./source/ERP_System_Project_Overview.docx) (preserved unchanged).
- Legacy onboarding guide: [DEVELOPMENT.md](./DEVELOPMENT.md) (merged into [10 - Development Workflow](./10-development-workflow.md)).
