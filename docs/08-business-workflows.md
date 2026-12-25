# 08 - Business Workflows

## 1. Sales-to-Invoice Workflow (`Proposed`)

Owned by **Endrias** (`crm`, `sales`), integrating with **Kenenisa's** `inventory` module.

### Happy Path

```mermaid
flowchart LR
    C["1. Select/Create Customer (CRM)"] --> Q["2. Quotation (Optional)"]
    Q --> SO["3. Create Sales Order (DRAFT)"]
    SO -->|"Confirm (Decision #3)"| RES["4. Reserve Stock (Inventory)"]
    RES -->|"One Full Delivery (Decision #4)"| DEL["5. Fulfill Delivery & Deduct Stock"]
    DEL -->|"One Invoice (Decision #4)"| INV["6. Generate Customer Invoice"]
    INV --> AUD["7. Audit Log & Dashboard"]
```

### Agreed Business Rules (`Proposed`)

1. **Stock Reservation (Decision #3):**
   - Confirming a `SalesOrder` calls `inventoryService.reserveStock` inside a database transaction, incrementing `StockLevel.reservedQty`.
   - Confirmation must fail if available stock (`quantityOnHand - reservedQty`) is insufficient for any `STORABLE` line item.
   - Cancelling a confirmed `SalesOrder` (prior to delivery) calls `inventoryService.releaseReservation` to decrement `reservedQty`.
2. **Full Delivery & Single Invoice (Decision #4):**
   - Each confirmed `SalesOrder` has **one full `Delivery`** (no partial deliveries in MVP).
   - Completing the `Delivery` calls `inventoryService.fulfillDelivery`, which atomically decrements both `reservedQty` and `quantityOnHand` and writes a `DELIVERY` row to `StockMovement`.
   - After delivery, **one `Invoice`** is generated for the full order (no partial invoicing in MVP).

### Exception Cases (`Proposed` / `Undecided`)

- Insufficient stock at confirmation → reject confirmation with clear per-SKU shortage details (`Proposed`).
- Cancellation after delivery → `Undecided` (credit note / return flow not yet defined for MVP).
- **Open Business Rules (`Undecided`):** Tax calculation, discount rules, quotation expiry, warehouse selection on multi-warehouse orders, payment status tracking on invoices, and handling `CONSUMABLE`/`SERVICE` items in delivery.

---

## 2. Purchase-to-Stock Workflow (`Partial`)

Spans **Endrias** (`purchase-requests`) and **Kenenisa** (`suppliers`, `purchases`, `inventory`).

### Happy Path

```mermaid
flowchart LR
    PR["1. Purchase Request (Endrias - Proposed)"] -->|"Approve & Convert"| PO["2. Purchase Order DRAFT (Kenenisa - Implemented)"]
    PO -->|"Submit & Approve"| APP["3. PO APPROVED"]
    APP -->|"Partial or Full Receipt (Decision #5)"| GRN["4. Goods Receipt (GRN)"]
    GRN --> STK["5. Increment StockLevel + RECEIPT Movement"]
    STK --> STS["6. PO PARTIALLY_RECEIVED or COMPLETED"]
```

### Current Implementation vs. Required Rules

| Rule                                  | Current Code State                                                                                                                                   | Target Rule (`Proposed`)                                                                                                                                                                   |
| :------------------------------------ | :--------------------------------------------------------------------------------------------------------------------------------------------------- | :----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Purchase Request Handoff**          | `Proposed` (Not built)                                                                                                                               | Endrias's `PurchaseRequest` (`DRAFT` → `SUBMITTED` → `APPROVED`) converts into Kenenisa's `DRAFT` `PurchaseOrder` (Decision #7).                                                           |
| **PO State Transitions**              | `Partial` — `updateStatus` allows any status to any status ([purchase.service.ts](../apps/api/src/modules/purchases/purchase.service.ts#L204-L246)). | Enforce valid transitions: `DRAFT` → `SUBMITTED` → `APPROVED` → (`PARTIALLY_RECEIVED` → `COMPLETED`), or `CANCELLED` before receiving.                                                     |
| **Approved-Only Receiving**           | `Partial` — `receiveGoods` only blocks `CANCELLED` and `COMPLETED`; allows receiving `DRAFT`/`SUBMITTED` POs.                                        | **Decision #5:** Goods can be received **only** when PO status is `APPROVED` or `PARTIALLY_RECEIVED`.                                                                                      |
| **Over-Receiving & Partial Receipts** | `Partial` — Partial receipts work, but `receiveGoods` does not block `receivedQty > orderedQty`, `qty <= 0`, or unknown `productId`s.                | **Decision #5:** Allow partial receipts (`PARTIALLY_RECEIVED`), but **block over-receiving** (`existingReceived + incomingQty > orderedQty`) and reject `qty <= 0` or items not on the PO. |
| **Inventory Boundary**                | `Partial` — `purchase.service.ts` writes directly to `StockLevel` and `StockMovement`.                                                               | Delegate to `inventoryService.receiveStock(tx, ...)` inside the same transaction.                                                                                                          |

### Open Business Rules (`Undecided`)

- Can one `PurchaseRequest` be split across multiple suppliers/POs, or multiple PRs merged into one PO?
- Does receiving goods update `Product.costPrice` (e.g., last cost or moving average)?
- Can a `PARTIALLY_RECEIVED` PO be closed/cancelled if the supplier cannot deliver the remaining balance?
- How are `SERVICE` or `CONSUMABLE` items handled on a PO/GRN?
