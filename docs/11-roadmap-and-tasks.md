# 11 - Roadmap and Tasks

All tasks below are `Proposed` unless marked otherwise. New frontend screens are gated on approved UI designs (Decision #1).

## Priority 1: Security, Tenant Verification & Initial Migration (Immediate)

| Task                                                                                                                                                                                                   | Owner    | Blocked By                                                               | Done Criteria                                                                                                                            |
| :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :------- | :----------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- |
| **P1.1** Add `Organization` and `OrganizationMember` (`userId` `@unique`) to `schema.prisma`; add `GoodsReceiptItem` → `Product` FK                                                                    | Endrias  | —                                                                        | Schema updated, `prisma generate` passes.                                                                                                |
| **P1.2** Create initial Prisma migration (`apps/api/prisma/migrations/`)                                                                                                                               | Endrias  | P1.1                                                                     | `prisma migrate dev` runs cleanly from empty PostgreSQL DB.                                                                              |
| **P1.3** Replace header-trusting `tenantContext` with server-side membership lookup from `req.user.id`; add org creation/onboarding endpoint                                                           | Endrias  | P1.1                                                                     | `x-organization-id` ignored; users without membership get `403`.                                                                         |
| **P1.4** Apply `requireAuth` to all 9 business routers (`uom`, `categories`, `products`, `warehouses`, `inventory`, `suppliers`, `purchases`, `notifications`, `dashboard`)                            | Endrias  | —                                                                        | Unauthenticated requests to any business route return `401`. Must merge together with the `credentials: 'include'` cookie fix in `P1.5`. |
| **P1.5** Refactor `catalog.service.ts` & `operations.service.ts` to use `VITE_API_URL`, `credentials: 'include'` (cookie fix), and drop hardcoded `x-organization-id`                                  | Kenenisa | P1.4 (cookie fix merges together); P1.3 (org header removal & E2E check) | Cookie fix lands with `P1.4`; after `P1.3`, existing UI works end-to-end with cookie auth and server-resolved org.                       |
| **P1.6** Add Zod validation + `AppError` / `next(error)` handling to all 8 operational modules (`uom`, `categories`, `products`, `warehouses`, `inventory`, `suppliers`, `purchases`, `notifications`) | Endrias  | —                                                                        | Invalid payloads return `422` with `errors[]` via `errorHandler`; successful responses unchanged.                                        |
| **P4.1** Set up Vitest + Supertest and GitHub Actions CI targeting `main` (Decision #8)                                                                                                                | Endrias  | P1.4                                                                     | `typecheck`, `format:check`, `build`, and tests run on every PR.                                                                         |

## Priority 2: UI Design Gate, RBAC & Workflow Contracts

| Task                                                                                                                                                                    | Owner              | Blocked By | Done Criteria                                                                                     |
| :---------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------- | :--------- | :------------------------------------------------------------------------------------------------ |
| **P2.1** Create & approve UI/UX designs for all MVP screens (see [09 - UI Guidelines](./09-ui-guidelines.md))                                                           | Endrias & Kenenisa | —          | Approved design specs/screens exist before building new UI.                                       |
| **P2.2** Implement `Role`, `Permission`, `RolePermission`, `MemberRole`, default role seeding, and `requirePermission` middleware                                       | Endrias            | P1.3       | Protected routes enforce RBAC; unauthorized actions return `403`.                                 |
| **P2.3** Implement `AuditLog` model, `auditService.log`, and wire into core mutations (Decision #6)                                                                     | Endrias            | P1.3       | Key state transitions persist immutable audit entries.                                            |
| **P2.4** Enforce PO state machine & receiving guards (`APPROVED`/`PARTIALLY_RECEIVED` only, block over-receiving, `qty > 0`, PO item check) (Decision #5)               | Endrias            | P1.6       | Invalid transitions or over-receipts fail with `400`/`422`.                                       |
| **P2.5** Expose `reserveStock`, `releaseReservation`, `fulfillDelivery`, and `receiveStock` on `inventoryService`; refactor `purchase.service.ts` to use `receiveStock` | Endrias            | P1.6       | `inventoryService` is the sole writer to `StockLevel` and `StockMovement`.                        |
| **P2.6** Define `CreatePurchaseOrderFromRequestInput` contract and implement `purchaseService.createFromRequest`                                                        | Endrias            | P1.6       | Shared DTO in `@erp/shared`; creates `DRAFT` PO linked to `purchaseRequestId` inside transaction. |

## Priority 3: Core MVP Business Modules (Backend + Approved UI)

| Task                                                                                                              | Owner    | Blocked By             | Done Criteria                                                                              |
| :---------------------------------------------------------------------------------------------------------------- | :------- | :--------------------- | :----------------------------------------------------------------------------------------- |
| **P3.1** Organization & User/Role management UI + Active Sessions UI                                              | Endrias  | P2.1, P2.2             | Org admin can invite/manage users, roles, and revoke sessions.                             |
| **P3.2** `PurchaseRequest` module + PR→PO handoff contract (Decision #7) + UI                                     | Endrias  | P2.1, P2.2, P2.3, P2.6 | Approved PR converts to `DRAFT` PO via `purchaseService.createFromRequest`.                |
| **P3.3** `CRM` module (`Customer`, `Contact`, `Lead`, `Opportunity`) + UI                                         | Endrias  | P2.1, P2.2, P2.3       | Org-scoped CRM CRUD & customer selection ready for Sales.                                  |
| **P3.4** `Sales` module (`Quotation`, `SalesOrder`, single `Delivery`, single `Invoice`) + UI (Decisions #3 & #4) | Endrias  | P2.1, P2.5, P3.3       | Confirm reserves stock; full delivery deducts stock; cancel releases; 1 invoice generated. |
| **P3.5** Align existing Catalog, Inventory, Procurement, Dashboard, and Notification UIs to approved designs      | Kenenisa | P2.1, P1.5             | All operational screens match approved design system.                                      |

## Priority 4: Testing & MVP Launch Readiness

| Task                                                                        | Owner    | Blocked By       | Done Criteria                                            |
| :-------------------------------------------------------------------------- | :------- | :--------------- | :------------------------------------------------------- |
| **P4.2a** Integration & E2E tests: tenant isolation, RBAC, Sales-to-Invoice | Endrias  | P3.2, P3.4       | Tenant, RBAC, and Sales-to-Invoice E2E tests pass in CI. |
| **P4.2b** Integration & E2E tests: Purchase-to-Stock                        | Kenenisa | P2.4, P2.5, P3.2 | Purchase-to-Stock E2E tests pass in CI.                  |

## Priority 5: Deployment & MVP Launch (`Proposed`)

| Task                                                                                                                   | Owner                                                           | Blocked By         | Done Criteria                                                                 |
| :--------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------- | :----------------- | :---------------------------------------------------------------------------- |
| **P5.1** Provision production hosting, managed PostgreSQL, HTTPS, secrets; configure launch monitoring & backup checks | Endrias (hosting/infra) & Kenenisa (monitoring & backup checks) | P4.1, P4.2a, P4.2b | Production environment passes readiness, monitoring, & backup restore checks. |
| **P5.2** Onboard initial SMB users, collect feedback, and prioritize fixes                                             | Endrias & Kenenisa                                              | P5.1               | Initial pilot organizations running MVP workflows in production.              |

## Post-MVP Expansion (`Proposed` — Deferred)

- Improve usability, reliability, and performance based on real pilot feedback.
- Finalize open-core licensing, commercial packaging, and support model.
- Evaluate future modules (Accounting, HR/Payroll, POS, Manufacturing, Mobile, AI) only after MVP stability is confirmed.
