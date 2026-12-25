# 02 - MVP Scope

This document defines the Minimum Viable Product (MVP) scope based on team decisions and platform goals.

## 1. Core Platform Capabilities (MVP)

| Capability                              | Owner    | Status                       | Notes                                                                                                                                   |
| :-------------------------------------- | :------- | :--------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------- |
| Authentication & Sessions               | Endrias  | `Implemented`                | Register, login, logout, `/me`, session list/revoke, HTTP-only cookie + bcrypt + rate limiting.                                         |
| Business Route Auth Enforcement         | Endrias  | `Proposed` (Missing)         | `requireAuth` is currently only on `/auth/me` and `/auth/sessions*`.                                                                    |
| Organization Management & Multi-Tenancy | Endrias  | `Partial`                    | `organizationId` exists on tables, but `Organization` & `OrganizationMember` tables do not exist and `x-organization-id` is unverified. |
| User Management & Invitations           | Endrias  | `Proposed`                   | `apps/api/src/modules/users` and `apps/web/src/modules/users` contain only `.gitkeep`.                                                  |
| Roles & Permissions (RBAC)              | Endrias  | `Proposed`                   | `apps/api/src/modules/roles` contains only `.gitkeep`.                                                                                  |
| Audit Logs                              | Endrias  | `Proposed`                   | Assigned to Endrias (Decision #6). Not yet in schema or code.                                                                           |
| Operational Dashboard                   | Kenenisa | `Implemented` (UI `Partial`) | Backend KPIs & frontend `OperationalDashboard.tsx` exist; UI awaits approved design baseline.                                           |
| Notifications                           | Kenenisa | `Implemented` (UI `Partial`) | In-app notifications & manual low-stock scan endpoint exist.                                                                            |

## 2. Business Operation Modules (MVP)

| Module                                                      | Owner    | Status                                | Notes                                                                                                                                               |
| :---------------------------------------------------------- | :------- | :------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------- |
| Product Management (Products, Categories, UoM)              | Kenenisa | `Implemented` (Validation `Partial`)  | CRUD APIs and `CatalogView.tsx` exist; lacks Zod validation and `requireAuth`.                                                                      |
| Inventory & Warehouse Management                            | Kenenisa | `Implemented` (Reservation `Partial`) | Warehouses, `StockLevel`, `StockMovement`, adjustments, `checkAvailability`; reservation mutation methods (`reserve`/`release`) not yet built.      |
| Suppliers                                                   | Kenenisa | `Implemented` (Validation `Partial`)  | Supplier CRUD API & UI exist.                                                                                                                       |
| Purchase Requests                                           | Endrias  | `Proposed`                            | Added to MVP, owned by Endrias (Decision #7). Handoff to Kenenisa's Purchase Orders defined in [04 - Module Boundaries](./04-module-boundaries.md). |
| Purchase Orders & Goods Receiving                           | Kenenisa | `Implemented` (Guards `Partial`)      | PO & GRN implemented; missing state-machine & receiving guards (Decision #5).                                                                       |
| CRM (Customers, Contacts, Leads, Opportunities)             | Endrias  | `Proposed`                            | `apps/api/src/modules/crm` and `apps/web/src/modules/crm` contain only `.gitkeep`.                                                                  |
| Sales Management (Quotations, Orders, Deliveries, Invoices) | Endrias  | `Proposed`                            | `apps/api/src/modules/sales` and `apps/web/src/modules/sales` contain only `.gitkeep`.                                                              |

## 3. Explicitly Deferred (Post-MVP)

**Status:** `Proposed` (Deferred)

The following expansion modules are **out of scope** for the MVP and must not be started until the MVP is stable and the team formally agrees to expand priorities:

- Accounting and Finance (general ledger, expenses, financial statements)
- Human Resources and Payroll
- Project Management
- Point of Sale (POS)
- Manufacturing (BOM, production planning)
- E-commerce
- Fleet Management
- AI Capabilities
- Mobile Application
