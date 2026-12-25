# 01 - Project Overview

## 1. Vision and Problem Statement

**Status:** `Proposed`

**ERP-System** is a collaborative commercial Enterprise Resource Planning (ERP) platform designed for small and medium-sized businesses (SMBs). Inspired by established ERP products such as Odoo and ERPNext while developing its own architecture, user experience, capabilities, and business model, the platform centralizes business operations into one integrated system with isolated multi-tenant data and role-based access control.

Many SMBs rely on disconnected spreadsheets and separate tools for customer records, sales, purchasing, stock tracking, and reporting—leading to duplicated data, inconsistent records, manual errors, and limited operational visibility. ERP-System aims to connect these operations and provide a consistent source of business information.

| Project Attribute     | Value                                                            |
| :-------------------- | :--------------------------------------------------------------- |
| Project Type          | Commercial Enterprise Resource Planning (ERP) platform           |
| Architecture Approach | Modular monolith with a proposed hybrid open-core business model |
| Target Customers      | Small and medium-sized businesses (SMBs)                         |
| Development Team      | Two developers: **Endrias** and **Kenenisa**                     |
| Core Technologies     | React, TypeScript, Node.js, Express.js, Prisma, PostgreSQL       |

## 2. Commercial Model

**Status:** `Undecided` (direction `Proposed`)

The planned business direction is a **hybrid open-core** model:

- **Open-Source Core:** Essential ERP modules available under an open-source license (exact license `Undecided`; root `package.json` currently sets `"license": "UNLICENSED"`).
- **Commercial / Enterprise Offerings:**
  - Monthly or annual SaaS subscription plans.
  - Premium modules or advanced functionality.
  - Deployment, data migration, and implementation services.
  - Business-specific customization and third-party integration.
  - Technical support, training, and maintenance.

## 3. Technology Stack

| Layer                       | Technology                                                  | Status                                                  |
| :-------------------------- | :---------------------------------------------------------- | :------------------------------------------------------ |
| Frontend                    | React 18, TypeScript, Vite 6, Tailwind CSS, React Router v7 | `Implemented`                                           |
| Frontend Data Fetching      | TanStack Query                                              | `Undecided` (listed in root `README.md`, not installed) |
| Backend Runtime & Framework | Node.js (v20+), Express.js, TypeScript (ESM)                | `Implemented`                                           |
| Validation                  | Zod                                                         | `Partial` (used in `auth` only)                         |
| ORM & Database              | Prisma ORM, PostgreSQL 16                                   | `Implemented` (no migrations folder yet)                |
| Monorepo                    | npm Workspaces (`apps/*`, `packages/*`)                     | `Implemented`                                           |
| Testing                     | Jest / Vitest                                               | `Undecided` (listed in root `README.md`, not installed) |
| API Docs                    | Swagger / OpenAPI                                           | `Undecided` (listed in root `README.md`, not installed) |

## 4. Team Ownership

Two full-stack developers own vertical slices (database, backend, frontend, and tests) of their assigned modules:

| Developer    | Primary Ownership                                                                                                                                                                                                                                                                                      |
| :----------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Endrias**  | Architecture & shared standards, Authentication & Sessions (`Implemented`), Organizations & Multi-tenancy (`Partial`), Users & RBAC (`Proposed`), Audit Logs (`Proposed`), CRM (`Proposed`), Purchase Requests (`Proposed`), Sales & Invoicing Foundation (`Proposed`), Platform Security (`Partial`). |
| **Kenenisa** | Products, Categories & UoM (`Implemented`), Warehouses & Inventory / Stock Movements (`Implemented`), Suppliers (`Implemented`), Purchase Orders & Goods Receiving (`Implemented`), Notifications (`Implemented`), Operational Dashboard & Reporting (`Implemented`).                                  |

## 5. Known Conflicts with Root `README.md`

Per documentation rules, the root `README.md` is not edited by this doc set; the following conflicts exist between root `README.md` and the current architecture/decisions:

1. **Multi-tenancy model:** Root `README.md` states _"Users may belong to multiple organizations."_ Decision #2 in [12 - Decisions](./12-decisions.md) establishes **one organization per user** for the MVP.
2. **Frontend & tooling stack:** Root `README.md` lists TanStack Query, Swagger/OpenAPI, Jest/Vitest, and GitHub Actions—none of which are installed or configured in the repository.
3. **Project status & roadmap table:** Root `README.md` marks Phase 2 ("Architecture and Repository Setup") as _In Progress_ and Phases 3–9 as _Planned_, whereas several Phase 3–9 modules (Auth, Catalog, Inventory, Purchasing, Dashboard) already have `Implemented` or `Partial` code.
4. **Module ownership:** Root `README.md` omits **Audit Logs** from the ownership table and assigns all of **Purchase Management** to Kenenisa; Decisions #6 and #7 assign **Audit Logs** and **Purchase Requests** to **Endrias**.

## 6. Core Engineering Principles

**Status:** `Proposed`

- **Foundation first:** Establish authentication, tenant isolation, and RBAC before exposing or expanding business modules.
- **Workflows before tables:** Model real business workflows before finalizing database schemas and APIs.
- **Enforce rules on the backend:** Tenant isolation, authorization, stock checks, and state transitions must be enforced server-side, never only in the UI.
- **Shared contracts:** Define shared entities and module interfaces so neither developer creates duplicate or conflicting models.
- **Atomic transactions:** Use database transactions wherever multiple related records must succeed or fail together.
- **End-to-end verification:** Test complete business workflows, not only isolated CRUD endpoints.
- **Keep MVP focused:** Defer accounting, payroll, manufacturing, and other expansion modules until the MVP core is stable.

## 7. Essential Concepts & Glossary

| Concept                  | Meaning in This Project                                                                                    |
| :----------------------- | :--------------------------------------------------------------------------------------------------------- |
| **ERP**                  | Integrated system managing connected business operations and shared data.                                  |
| **SaaS**                 | Software delivered over a network, typically via subscription.                                             |
| **Multi-tenancy**        | Multiple organizations share the platform while their data and access remain strictly isolated.            |
| **RBAC**                 | Role-Based Access Control: permissions are assigned to roles and users receive access through their roles. |
| **Modular Monolith**     | A single deployable backend organized into independent business modules with controlled interfaces.        |
| **Database Transaction** | A group of database operations that succeed or fail together to preserve consistency.                      |
| **Audit Log**            | Immutable record of important actions, including who performed an action and when.                         |
| **Open-Core**            | Distribution model combining an open-source core with commercial/enterprise capabilities and services.     |
