# 06 - Multi-Tenancy and RBAC

## 1. Multi-Tenancy Architecture

### Current State (`Partial` — Critical Security Gap)

- Database tables include `organizationId` and composite unique keys/indexes.
- However, [tenant.middleware.ts](../apps/api/src/middleware/tenant.middleware.ts) trusts an unverified `x-organization-id` request header and falls back to `DEFAULT_ORG_ID` (`00000000-0000-0000-0000-000000000001`).
- [catalog.service.ts](../apps/web/src/services/catalog.service.ts) and [operations.service.ts](../apps/web/src/services/operations.service.ts) hardcode that default UUID in request headers.
- All 9 business routers (`uom`, `categories`, `products`, `warehouses`, `inventory`, `suppliers`, `purchases`, `notifications`, `dashboard`) lack `requireAuth`.

### Target State (`Proposed` — Priority #1)

Per **Decision #2 (One organization per user)**:

1. **Schema:** Add `Organization` and `OrganizationMember`:
   - `Organization`: `id`, `name`, `slug` (unique), `status`, `createdAt`, `updatedAt`.
   - `OrganizationMember`: `id`, `organizationId` (FK → `Organization`), `userId` (`@unique`, FK → `User`), `status`, `joinedAt`.
   - The unique constraint on `userId` enforces **at most one organization per user** at the database level.
2. **Server-Side Tenant Resolution:**
   - Every business route **must** run `requireAuth` before `tenantContext`.
   - `tenantContext` **must ignore** client-supplied `x-organization-id` and `x-user-id` headers. Instead, it looks up `OrganizationMember` by `req.user.id` (or reads a server-verified session/user membership) and sets `req.organizationId`.
   - If an authenticated user has no `OrganizationMember` record yet, business routes reject with `403 Forbidden` (`ORGANIZATION_REQUIRED`) until they create or accept an organization invite.
3. **Query Defense-in-Depth:**
   - Every `find*`, `update*`, and `delete*` Prisma query on tenant-scoped models must include `organizationId` in the `where` clause (avoiding bare `{ where: { id } }` mutations).

## 2. Authentication & Session Security (`Implemented`)

- Password hashing: `bcryptjs` with 12 salt rounds ([auth.hasher.ts](../apps/api/src/modules/auth/auth.hasher.ts)).
- Session tokens: 32 random bytes (`crypto.randomBytes`), SHA-256 hashed in `sessions.token_hash`, stored in `httpOnly`, `sameSite: 'lax'` cookie (`secure` in production) ([auth.session-utils.ts](../apps/api/src/modules/auth/auth.session-utils.ts), [auth.cookie.ts](../apps/api/src/modules/auth/auth.cookie.ts)).
- Rate limiting: 25 requests per 15 minutes on `/auth/login` and `/auth/register` ([auth.limiter.ts](../apps/api/src/modules/auth/auth.limiter.ts)).

## 3. Role-Based Access Control (RBAC) (`Proposed`)

### Model

- `Role`: org-scoped (`id`, `organizationId`, `name`, `isSystem`).
- `Permission`: catalog of `resource:action` keys (e.g., `products:read`, `purchases:approve`, `sales:confirm`).
- `RolePermission`: join table linking `Role` ↔ `Permission`.
- `MemberRole`: join table linking `OrganizationMember` ↔ `Role`.
- Middleware: `requirePermission('module:action')` placed after `requireAuth` and `tenantContext`.

### Proposed Initial Permission Matrix (`Proposed` / `Undecided` for final sign-off)

_(Note: A `Platform Administrator` role for cross-tenant platform operations is `Undecided` / deferred until SaaS hosting is configured.)_

| Module / Capability                    | Org Admin |  Sales Manager   |       Sales Rep        |  Warehouse Manager   |  Purchasing Officer   |
| :------------------------------------- | :-------: | :--------------: | :--------------------: | :------------------: | :-------------------: |
| Organization & Settings                |   Full    |        —         |           —            |          —           |           —           |
| Users & Roles                          |   Full    |        —         |           —            |          —           |           —           |
| Audit Logs                             |   View    |        —         |           —            |          —           |           —           |
| CRM (Customers / Leads)                |   Full    |       Full       | Create / Read / Update |          —           |           —           |
| Sales (Quotations / Orders / Invoices) |   Full    |  Full + Approve  | Create / Read / Update |    Read (Orders)     |           —           |
| Catalog (Products / Categories / UoM)  |   Full    |       Read       |          Read          |         Full         |         Read          |
| Inventory & Warehouses                 |   Full    |       Read       |          Read          |         Full         |         Read          |
| Purchase Requests                      |   Full    |       Read       |     Create / Read      |    Create / Read     |         Read          |
| Suppliers, POs & Goods Receiving       |   Full    |        —         |           —            |    Receive Goods     |  Create / Manage POs  |
| Dashboard & Notifications              |   Full    | Sales + Ops View |       Own Alerts       | Inventory + Ops View | Purchasing + Ops View |
