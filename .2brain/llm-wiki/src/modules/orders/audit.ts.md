---
source: src/modules/orders/audit.ts
generated_at: 2026-12-19T11:39:51.713910+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/audit.ts

## Purpose
Declares the audit actions the orders module emits and registers them into the app-wide audit action union via TypeScript module augmentation, rather than a shared enum. Action names carry no `admin.`/`user.` prefix for actions that either role can perform, because `actorRole` on each audit record already says who acted (e.g. `order.created` fires from both an admin write and a customer checkout). The `admin.` and `system.` prefixes are used only where the action is staff-only or has no human actor.

## Key elements
- `ordersAuditActions`: a `const` object mapping action keys to string values:
  - Reads/exports: `ADMIN_ORDER_VIEWED` (`admin.order.viewed`), `ADMIN_ORDERS_EXPORTED` (`admin.orders.exported`). The export `metadata` carries the filter and row count, never a row.
  - Lifecycle: `ORDER_CREATED`, `ORDER_UPDATED`, `ORDER_DELETED`, `ORDER_RESTORED`.
  - Cancellation: `ORDER_CANCELED` (`order.canceled`), the one order write a customer performs. `metadata` carries `cause`, `refund` and `paid`.
  - Admin override: `ORDER_STATUS_OVERRIDDEN`. `metadata` carries mode/from/to/reason.
  - Corrections: `ADMIN_ORDER_ADDRESS_CORRECTED` and `ADMIN_ORDER_BILLING_CORRECTED`. Neither stores the address or VAT number in `metadata`.
  - Notes: `ADMIN_ORDER_NOTE_ADDED` and `ADMIN_ORDER_NOTE_DELETED`. `metadata` carries the entry id and the text's length, never the text.
  - Purchase holds: `ADMIN_ORDER_PURCHASE_HOLD_SET`, `ADMIN_ORDER_PURCHASE_HOLD_LIFTED` (also used to clear a review flag when no hold is in force; `metadata.inForce` distinguishes the two), `SYSTEM_ORDER_PURCHASE_HOLD_SET` (automatic, after repeated cancellations) and `SYSTEM_ORDER_PURCHASE_HOLD_FLAGGED` (flags an account for staff review without pausing it, after paid cancellations).
- `declare module '@infrastructure/observability/audit'`: augments `AuditActionMap` with an `orders` entry whose type is the union of all the values above.

## Relationships
- Extends `AuditActionMap` from `@infrastructure/observability/audit`. The file's header comment points to `modules/account/audit.ts` as the pattern it follows; that file is not one of this page's graph neighbors.
- The neighbor services (`src/modules/orders/services/address.ts`, `billing.ts`, `cancel.ts`, `crud.ts`, `export.ts`, `override.ts`, `purchase-hold-records.ts`, `remove.ts`, `timeline.ts`) and `src/modules/orders/controllers/get-order.ts` correspond to the actions declared here, such as address/billing correction, cancel, CRUD, export, override, hold records, delete/restore, timeline notes, and the admin order view.
- `src/modules/orders/module.ts` is also a neighbor in the graph.
- The integration tests (`billing-address`, `cancel`, `create-audit`, `delete-restore-audit`) in `src/modules/orders/tests/integration/` cover the audit trail for these actions.

## Notes
- Audit `metadata` is deliberately free of sensitive content: no addresses, no VAT numbers, no note text, no exported rows.
- These action counts are unrelated to the `cartCheckoutTotal`/`orderCreatedTotal` metrics, which count route requests rather than audit-trail orders.
- Because `as const` is used, values are literal types, so the augmentation yields a precise string union.
- Doc comments on some actions use `/* */` rather than `/** */`, so they won't appear as JSDoc in editor tooltips.
