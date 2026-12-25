# 05 - Database Design

**Database:** PostgreSQL 16 via Prisma ORM ([schema.prisma](../apps/api/prisma/schema.prisma)).  
**Migrations Status:** `Proposed` (Missing) — `apps/api/prisma/migrations/` does not exist yet. Creating the initial migration is part of the first roadmap priority.

## 1. Existing Schema (`Implemented`)

| Model               | Table                  | Purpose & Key Constraints                                                                                                                |
| :------------------ | :--------------------- | :--------------------------------------------------------------------------------------------------------------------------------------- |
| `SystemCheck`       | `system_checks`        | Health-check verification table.                                                                                                         |
| `User`              | `users`                | Global user identity (`email` unique, `passwordHash`, `UserStatus`).                                                                     |
| `Session`           | `sessions`             | Server-managed sessions (`tokenHash` unique, `expiresAt`, `revokedAt`, `userId` FK → `users`).                                           |
| `UnitOfMeasurement` | `units_of_measurement` | Org-scoped UoMs (`@@unique([organizationId, symbol])`).                                                                                  |
| `Category`          | `categories`           | Self-referencing hierarchical categories (`@@unique([organizationId, name])`).                                                           |
| `Product`           | `products`             | Org-scoped products (`STORABLE`, `CONSUMABLE`, `SERVICE`; `@@unique([organizationId, sku])`).                                            |
| `Warehouse`         | `warehouses`           | Org-scoped warehouses (`@@unique([organizationId, code])`).                                                                              |
| `StockLevel`        | `stock_levels`         | Current `quantityOnHand` and `reservedQty` (`@@unique([organizationId, productId, warehouseId])`).                                       |
| `StockMovement`     | `stock_movements`      | Immutable ledger (`RECEIPT`, `DELIVERY`, `INTERNAL`, `ADJUSTMENT_IN`, `ADJUSTMENT_OUT`).                                                 |
| `Supplier`          | `suppliers`            | Org-scoped vendors (`@@unique([organizationId, code])`).                                                                                 |
| `PurchaseOrder`     | `purchase_orders`      | PO header (`DRAFT`, `SUBMITTED`, `APPROVED`, `PARTIALLY_RECEIVED`, `COMPLETED`, `CANCELLED`; `@@unique([organizationId, orderNumber])`). |
| `PurchaseOrderItem` | `purchase_order_items` | Line items (`orderedQty`, `receivedQty`, `unitPrice`, `totalPrice`).                                                                     |
| `GoodsReceipt`      | `goods_receipts`       | GRN header (`@@unique([organizationId, receiptNumber])`).                                                                                |
| `GoodsReceiptItem`  | `goods_receipt_items`  | Received product quantities.                                                                                                             |
| `Notification`      | `notifications`        | In-app alerts (`LOW_STOCK`, `PO_APPROVED`, `GOODS_RECEIVED`, `SYSTEM_ALERT`).                                                            |

### Known Schema Gaps (`Partial`)

- **No `Organization` table:** `organizationId` is an unvalidated UUID column with no foreign key.
- **`GoodsReceiptItem` missing relation:** `productId` has no Prisma relation/FK to `Product`.
- **Child line-item scoping:** `PurchaseOrderItem` and `GoodsReceiptItem` do not carry `organizationId` directly (they rely on parent FKs).
- **Audit user references:** `createdBy` / `receivedBy` are plain strings, not FKs to `User`.

## 2. Proposed Schema Additions (`Proposed`)

| Area                    | Proposed Models                                                                     | Key Rules                                                                                        |
| :---------------------- | :---------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------- |
| Organizations & Tenancy | `Organization`, `OrganizationMember`                                                | `OrganizationMember.userId` is `@unique` (Decision #2: one organization per user).               |
| RBAC                    | `Role`, `Permission`, `RolePermission`, `MemberRole`                                | Org-scoped roles (`@@unique([organizationId, name])`) + global/seeded permission catalog.        |
| Audit Logs              | `AuditLog`                                                                          | `organizationId`, `userId`, `action`, `entityType`, `entityId`, `metadata` (JSONB), `createdAt`. |
| Purchase Requests       | `PurchaseRequest`, `PurchaseRequestItem`                                            | Owned by Endrias (Decision #7); `PurchaseOrder` adds optional `purchaseRequestId` FK.            |
| CRM                     | `Customer`, `Contact`, `Lead`, `Opportunity`                                        | Org-scoped customer master and pipeline entities.                                                |
| Sales & Invoicing       | `Quotation`, `QuotationItem`, `SalesOrder`, `SalesOrderItem`, `Delivery`, `Invoice` | One full `Delivery` and one `Invoice` per `SalesOrder` (Decision #4).                            |

## 3. Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Session : "has"
    User ||--o| OrganizationMember : "belongs to one (Proposed)"
    Organization ||--o{ OrganizationMember : "has"
    Organization ||--o{ Role : "defines (Proposed)"
    OrganizationMember ||--o{ MemberRole : "assigned (Proposed)"
    Role ||--o{ MemberRole : "granted to"

    Organization ||--o{ Product : "owns"
    Category ||--o{ Product : "categorizes"
    UnitOfMeasurement ||--o{ Product : "measures"
    Warehouse ||--o{ StockLevel : "stores"
    Product ||--o{ StockLevel : "tracked in"
    Product ||--o{ StockMovement : "ledger"

    Supplier ||--o{ PurchaseOrder : "fulfills"
    PurchaseRequest ||--o{ PurchaseOrder : "converts to (Proposed)"
    PurchaseOrder ||--o{ PurchaseOrderItem : "contains"
    PurchaseOrder ||--o{ GoodsReceipt : "receives"
    GoodsReceipt ||--o{ GoodsReceiptItem : "contains"

    Customer ||--o{ SalesOrder : "places (Proposed)"
    SalesOrder ||--o{ SalesOrderItem : "contains (Proposed)"
    SalesOrder ||--o| Delivery : "fulfilled by (Proposed)"
    SalesOrder ||--o| Invoice : "billed by (Proposed)"
```
