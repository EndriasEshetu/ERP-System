# 09 - UI Guidelines and Screen Inventory

## 1. Design-First Policy (`Proposed` — Decision #1)

- **Current UI is NOT the approved baseline.** Existing screens in `apps/web/src/modules/*` were built for functional verification only.
- **New screens must wait for approved designs.** Before implementing CRM, Sales, Organizations, Users/Roles, Purchase Requests, or Audit Logs—or redesigning existing screens—the team must produce and approve UI/UX designs (layout, navigation, typography, color tokens, spacing, and reusable components).
- Any technical or usability deviation from an approved design must be documented before implementation.

## 2. Design Brief (`Proposed`)

- **Target Persona:** SMB operators (org admins, sales reps, warehouse staff, purchasing officers) who need clear, low-friction workflows rather than dense enterprise clutter.
- **Navigation Shell:** Persistent sidebar/topbar with organization context, role-appropriate navigation links, notification bell/drawer, and user profile/session menu.
- **Core Reusable Components (to standardize in `apps/web/src/components/`):**
  - Data table (search, filter, sort, pagination, empty/loading states)
  - Form controls & validation error display (aligned with API `errors[]`)
  - Status badges (consistent across PO, PR, Sales Order, Delivery, Invoice)
  - Confirmation modal & slide-over/detail drawer
  - Toast/alert feedback banner

## 3. MVP Screen Inventory

| Screen / Area                                                        | Owner    | Code Status                       | Design Status                     |
| :------------------------------------------------------------------- | :------- | :-------------------------------- | :-------------------------------- |
| Login & Registration (`LoginPage.tsx`, `RegisterPage.tsx`)           | Endrias  | `Implemented` (unapproved)        | `Undecided` (needs design review) |
| Active Sessions Management                                           | Endrias  | `Proposed` (API exists, no UI)    | `Proposed` (awaiting design)      |
| Organization Onboarding & Settings                                   | Endrias  | `Proposed` (`.gitkeep`)           | `Proposed` (awaiting design)      |
| Users, Invitations & Role/Permission Matrix                          | Endrias  | `Proposed` (`.gitkeep`)           | `Proposed` (awaiting design)      |
| Audit Log Viewer                                                     | Endrias  | `Proposed`                        | `Proposed` (awaiting design)      |
| CRM (Customers, Contacts, Leads, Opportunities)                      | Endrias  | `Proposed` (`.gitkeep`)           | `Proposed` (awaiting design)      |
| Sales (Quotations, Sales Orders, Deliveries, Invoices)               | Endrias  | `Proposed` (`.gitkeep`)           | `Proposed` (awaiting design)      |
| Purchase Requests (List, Create, Approve)                            | Endrias  | `Proposed`                        | `Proposed` (awaiting design)      |
| Operational Dashboard (`OperationalDashboard.tsx`)                   | Kenenisa | `Implemented` (unapproved)        | `Undecided` (needs design review) |
| Catalog: Products, Categories, UoM (`CatalogView.tsx`)               | Kenenisa | `Implemented` (unapproved)        | `Undecided` (needs design review) |
| Inventory: Warehouses, Stock Levels, Movements (`InventoryView.tsx`) | Kenenisa | `Implemented` (unapproved)        | `Undecided` (needs design review) |
| Procurement: Suppliers, POs, Goods Receiving (`ProcurementView.tsx`) | Kenenisa | `Implemented` (unapproved)        | `Undecided` (needs design review) |
| Notifications Center / Drawer                                        | Kenenisa | `Partial` (embedded in Dashboard) | `Proposed` (awaiting design)      |
