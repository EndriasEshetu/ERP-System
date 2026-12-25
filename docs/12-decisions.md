# 12 - Architectural Decisions and Open Questions

## 1. Recorded Decisions (`Proposed` until implemented)

| #     | Decision                                                                                                                                           | Reason / Impact                                                                                                                 |
| :---- | :------------------------------------------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------ |
| **1** | **UI Design-First:** Create new UI designs first; current UI is not the approved baseline, and new screens wait for approved designs.              | Prevents rework across CRM, Sales, Org/RBAC, PR, and Audit screens and establishes a consistent design system.                  |
| **2** | **One organization per user:** Propose `OrganizationMember` with a unique `userId` constraint.                                                     | Simplifies tenant resolution (derived directly from `req.user.id` on the server) and avoids org-switcher UX complexity in MVP.  |
| **3** | **Sales stock lifecycle:** Reserve stock on `SalesOrder` confirmation, deduct on delivery, release reservation on cancellation.                    | Prevents overselling while keeping `quantityOnHand` accurate until physical shipment.                                           |
| **4** | **Single delivery & invoice:** One full delivery per sales order, then one invoice. No partial delivery or partial invoicing in MVP.               | Keeps MVP sales-to-invoice workflow and inventory deduction simple and reliable.                                                |
| **5** | **PO receiving rules (implemented):** Goods can be received only against `APPROVED` or `PARTIALLY_RECEIVED` purchase orders. Partial receipts are allowed. Over-receiving is blocked, including duplicate lines in one receipt and two receipts at the same time. Only receiving sets `PARTIALLY_RECEIVED` or `COMPLETED`. Cancellation is allowed only before any goods are received. A `PARTIALLY_RECEIVED` order cannot be cancelled or closed; the remaining quantity must be received. Stock already received stays in inventory. | Enforces procurement controls while supporting real-world split supplier shipments, and keeps received stock when a supplier ships less than the full order. |
| **6** | **Audit logs ownership:** Endrias owns Audit Logs.                                                                                                 | Aligns with Endrias's platform/security ownership.                                                                              |
| **7** | **Purchase Requests in MVP:** Included in MVP, owned by Endrias, with a defined handoff to Kenenisa's Purchase Orders.                             | Completes the internal request → approval → vendor PO procurement cycle.                                                        |
| **8** | **Git branching:** Feature branches (`feature/*`, `fix/*`) with pull requests into `main`.                                                         | Keeps `main` as the single integration branch and resolves the branch conflict between `README.md` and legacy `DEVELOPMENT.md`. |

## 2. Open Questions (`Undecided`)

These items must be decided by Endrias and Kenenisa before the corresponding modules are implemented:

### Business Rules

1. **Tax & Pricing:** How are taxes (VAT/sales tax), line-item discounts, and currency formatting handled on Quotations, Sales Orders, Invoices, and Purchase Orders?
2. **Post-Delivery Cancellation / Returns:** What happens if a customer returns goods or cancels an order _after_ the single full delivery and invoice are created?
3. **Invoice Payment Tracking:** Does the MVP `Invoice` model track payment status (`UNPAID`, `PAID`) and due dates, or only document generation?
4. **PR → PO Conversion:** Can one `PurchaseRequest` be split across multiple suppliers/POs, or multiple PRs merged into a single PO?
5. **PO Costing:** Should goods receipt update `Product.costPrice` (e.g., last cost vs. moving average)? Closure of a `PARTIALLY_RECEIVED` order is decided: it cannot be cancelled or closed, and it is completed only by receiving the remaining quantity.
6. **Service / Consumable Products:** How should `SERVICE` and `CONSUMABLE` products behave in `SalesOrder` delivery and `PurchaseOrder` receiving (skip stock checks/movements)?

### Platform, UI & Commercial

7. **Design Tooling & Owner:** Which tool (e.g., Figma) will be used to produce the approved UI designs, and who is designing/reviewing them?
8. **RBAC Granularity:** Is the proposed 5-role permission matrix in [06 - Multi-Tenancy and RBAC](./06-multi-tenancy-and-rbac.md) final, or do roles need custom per-org editing in MVP?
9. **User Onboarding Flow:** When a user registers via `/register`, do they automatically create a new `Organization` (becoming Org Admin), or can they also be invited to an existing organization?
10. **Open-Core License & Hosting:** Which open-source license applies to the core, and where will the MVP be hosted?
