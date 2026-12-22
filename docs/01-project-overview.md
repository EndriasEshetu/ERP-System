# 01 - Project Overview

## 1. Vision and Problem Statement
**Status:** `Proposed` (source: [ERP_System_Project_Overview.docx](./source/ERP_System_Project_Overview.docx))

**ERP-System** is a collaborative commercial Enterprise Resource Planning (ERP) platform designed for small and medium-sized businesses (SMBs). Many SMBs rely on disconnected spreadsheets and separate tools for customer records, sales, purchasing, stock tracking, and reporting—leading to duplicated data, inconsistent records, manual errors, and limited operational visibility.

The platform centralizes these operations into a single integrated system with isolated multi-tenant data and role-based access control.

## 2. Commercial Model
**Status:** `Undecided` (direction `Proposed`)

The planned business direction is a **hybrid open-core** model:
- **Open-Source Core:** Essential ERP modules available under an open-source license (exact license `Undecided`; root `package.json` currently sets `"license": "UNLICENSED"`).
- **Commercial / Enterprise Offerings:** Optional premium modules, managed cloud hosting, implementation, customization, migration, and support services.

## 3. Technology Stack

| Layer | Technology | Status |
| :--- | :--- | :--- |
| Frontend | React 18, TypeScript, Vite 6, Tailwind CSS, React Router v7 | `Implemented` |
| Frontend Data Fetching | TanStack Query | `Undecided` (listed in root `README.md`, not installed) |
| Backend Runtime & Framework | Node.js (v20+), Express.js, TypeScript (ESM) | `Implemented` |
| Validation | Zod | `Partial` (used in `auth` only) |
| ORM & Database | Prisma ORM, PostgreSQL 16 | `Implemented` (no migrations folder yet) |
| Monorepo | npm Workspaces (`apps/*`, `packages/*`) | `Implemented` |
| Testing | Jest / Vitest | `Undecided` (listed in root `README.md`, not installed) |
| API Docs | Swagger / OpenAPI | `Undecided` (listed in root `README.md`, not installed) |

## 4. Team Ownership

Two full-stack developers own vertical slices (database, backend, frontend, and tests) of their assigned modules:

| Developer | Primary Ownership |
| :--- | :--- |
| **Endrias** | Architecture & shared standards, Authentication & Sessions (`Implemented`), Organizations & Multi-tenancy (`Partial`), Users & RBAC (`Proposed`), Audit Logs (`Proposed`), CRM (`Proposed`), Purchase Requests (`Proposed`), Sales & Invoicing Foundation (`Proposed`), Platform Security (`Partial`). |
| **Kenenisa** | Products, Categories & UoM (`Implemented`), Warehouses & Inventory / Stock Movements (`Implemented`), Suppliers (`Implemented`), Purchase Orders & Goods Receiving (`Implemented`), Notifications (`Implemented`), Operational Dashboard & Reporting (`Implemented`). |

## 5. Known Conflicts with Root `README.md`
Per documentation rules, the root `README.md` is not edited by this doc set; the following conflicts exist between root `README.md` and the current architecture/decisions:
1. **Multi-tenancy model:** Root `README.md` states *"Users may belong to multiple organizations."* Decision #2 in [12 - Decisions](./12-decisions.md) establishes **one organization per user** for the MVP.
2. **Frontend & tooling stack:** Root `README.md` lists TanStack Query, Swagger/OpenAPI, Jest/Vitest, and GitHub Actions—none of which are installed or configured in the repository.
3. **Project status & roadmap table:** Root `README.md` marks Phase 2 ("Architecture and Repository Setup") as *In Progress* and Phases 3–9 as *Planned*, whereas several Phase 3–9 modules (Auth, Catalog, Inventory, Purchasing, Dashboard) already have `Implemented` or `Partial` code.
4. **Module ownership:** Root `README.md` omits **Audit Logs** from the ownership table and assigns all of **Purchase Management** to Kenenisa; Decisions #6 and #7 assign **Audit Logs** and **Purchase Requests** to **Endrias**.
