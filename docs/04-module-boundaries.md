# 04 - Module Boundaries and Contracts

## 1. Core Boundary Rule

**Status:** `Proposed` (partially violated in current code)

Modules must communicate through **exported service interfaces and shared DTOs in `@erp/shared`**, not by directly mutating another module's database tables.

> **Current Violation (`Partial`):** `apps/api/src/modules/purchases/purchase.service.ts` directly mutates `prisma.stockLevel` and `prisma.stockMovement` inside `receiveGoods`. It should delegate stock mutations to `inventoryService` (passing a Prisma transaction client `tx` so atomicity is preserved).

## 2. Module Ownership & Dependency Map

| Module                          | Owner    | Owns Tables                                                                          | Allowed Dependencies                                                                      |
| :------------------------------ | :------- | :----------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------- |
| `auth`                          | Endrias  | `User`, `Session`                                                                    | None (`Implemented`)                                                                      |
| `organizations`                 | Endrias  | `Organization`, `OrganizationMember`                                                 | `auth` (`Proposed`)                                                                       |
| `users`                         | Endrias  | `User` (admin views), invites                                                        | `auth`, `organizations`, `roles` (`Proposed`)                                             |
| `roles`                         | Endrias  | `Role`, `Permission`, `RolePermission`, `MemberRole`                                 | `organizations` (`Proposed`)                                                              |
| `audit-logs`                    | Endrias  | `AuditLog`                                                                           | `organizations`, `auth` (`Proposed`)                                                      |
| `crm`                           | Endrias  | `Customer`, `Contact`, `Lead`, `Opportunity`                                         | `organizations`, `audit-logs` (`Proposed`)                                                |
| `uom`, `categories`, `products` | Kenenisa | `UnitOfMeasurement`, `Category`, `Product`                                           | `organizations` (`Implemented`)                                                           |
| `warehouses`, `inventory`       | Kenenisa | `Warehouse`, `StockLevel`, `StockMovement`                                           | `organizations`, `products` (`Implemented`)                                               |
| `purchase-requests`             | Endrias  | `PurchaseRequest`, `PurchaseRequestItem`                                             | `organizations`, `products`, `audit-logs` (`Proposed`)                                    |
| `suppliers`, `purchases`        | Kenenisa | `Supplier`, `PurchaseOrder`, `PurchaseOrderItem`, `GoodsReceipt`, `GoodsReceiptItem` | `organizations`, `products`, `inventory`, `purchase-requests` (`Implemented`/`Partial`)   |
| `sales`                         | Endrias  | `Quotation`, `SalesOrder`, `SalesOrderItem`, `Delivery`, `Invoice`                   | `organizations`, `crm`, `products`, `inventory`, `audit-logs` (`Proposed`)                |
| `notifications`                 | Kenenisa | `Notification`                                                                       | `organizations`, `inventory`, `purchases` (`Implemented`)                                 |
| `dashboard`                     | Kenenisa | None (read-only aggregator)                                                          | Read contracts from `products`, `inventory`, `purchases`, `sales` (`Implemented` for ops) |

## 3. Cross-Module Contracts

### A. Sales ↔ Inventory Contract

- `checkAvailability(organizationId, { productId, warehouseId?, requiredQty })` — `Implemented` in [inventory.service.ts](../apps/api/src/modules/inventory/inventory.service.ts).
- `reserveStock(tx, organizationId, warehouseId, items[])` — `Proposed`. Increments `StockLevel.reservedQty` atomically when a `SalesOrder` is confirmed (Decision #3). Fails if `quantityOnHand - reservedQty < qty`.
- `releaseReservation(tx, organizationId, warehouseId, items[])` — `Proposed`. Decrements `StockLevel.reservedQty` when a confirmed `SalesOrder` is cancelled (Decision #3).
- `fulfillDelivery(tx, organizationId, userId, warehouseId, referenceNumber, items[])` — `Proposed`. Atomically decrements both `reservedQty` and `quantityOnHand` and records a `DELIVERY` row in `StockMovement` (Decision #3 & #4).

### B. Purchase Requests (Endrias) → Purchase Orders (Kenenisa) Handoff

**Status:** `Proposed` (Decision #7)

1. **Ownership:** Endrias owns `PurchaseRequest` creation, submission, and approval. Kenenisa owns `PurchaseOrder` creation, approval, and receiving.
2. **Handoff Trigger:** Only an `APPROVED` `PurchaseRequest` can be converted into a `DRAFT` `PurchaseOrder` (or linked to one).
3. **Contract:**
   - `purchaseRequestService.getApprovedForConversion(organizationId, prId)` returns validated PR header + line items (`productId`, `requestedQty`, `uomId`).
   - `purchaseService.createFromRequest(tx, organizationId, userId, input)` (implemented by Endrias for `P2.6` while Kenenisa is unavailable; input contract in `@erp/shared` as `CreatePurchaseOrderFromRequestInput`: `{ purchaseRequestId, supplierId, expectedDate?, notes?, items: [{ productId, orderedQty, unitPrice }] }`) creates a `DRAFT` `PurchaseOrder` referencing `purchaseRequestId`, and `purchaseRequestService.markConverted(tx, organizationId, prId)` marks the PR converted within the same transaction so a PR cannot be converted twice without explicit policy.
   - Open questions on PR→PO splitting/merging are tracked in [12 - Decisions](./12-decisions.md).

### C. Purchasing ↔ Inventory Contract

- `receiveStock(tx, organizationId, userId, warehouseId, referenceNumber, items[])` — `Proposed` refactor of the direct DB writes in `purchase.service.ts` so `inventoryService` remains the single writer to `StockLevel` and `StockMovement`.

### D. Audit Log Contract

- `auditService.log(txOrPrisma, { organizationId, userId, action, entityType, entityId, metadata? })` — `Proposed` (Decision #6). All state-changing operations in Sales, Purchasing, Inventory, Users/Roles, and Organizations call this service.
