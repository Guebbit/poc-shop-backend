---
source: src/modules/orders/audit.ts
source_sha256: 8060aa8995313ce5ceffca83e2ae172f4a16408b100bfb57aebbf8fe55721653
context_sha256: e5b5046bdf77b2fe4c38945a1447a73df573eb751067b141240a684fb2b40b41
generated_at: 2026-12-14T13:17:58.792332+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/audit.ts

## Purpose
Declares the audit actions the orders module emits, as a const object, and registers them into the app-wide `AuditActionMap` through TypeScript module augmentation instead of a shared enum. Action names have no `admin.`/`user.` prefix (except where only an admin or the system can produce the event), because `actorRole` on each audit record already says who acted. For example, `order.created` is the same action for an admin write and a customer checkout. These actions are separate from the `cartCheckoutTotal`/`orderCreatedTotal` metrics, which count route requests.

## Key elements
- `ordersAuditActions`: a `const` object mapping keys to action strings.
  - Order lifecycle: `ORDER_CREATED` (`order.created`), `ORDER_UPDATED`, `ORDER_DELETED`, `ORDER_RESTORED`.
  - `ORDER_CANCELED` (`order.canceled`): the one order write a customer performs. `metadata` carries `cause`, `refund` and `paid`.
  - `ORDER_STATUS_OVERRIDDEN`: an admin skipped or corrected the normal lifecycle. `metadata` carries mode/from/to/reason.
  - Admin reads and exports: `ADMIN_ORDER_VIEWED` (staff opened someone else's order) and `ADMIN_ORDERS_EXPORTED`. `metadata` carries the filter and row count, never a row.
  - Admin corrections: `ADMIN_ORDER_ADDRESS_CORRECTED` and `ADMIN_ORDER_BILLING_CORRECTED`. `metadata` never carries the address or VAT number.
  - Admin notes: `ADMIN_ORDER_NOTE_ADDED` and `ADMIN_ORDER_NOTE_DELETED`. `metadata` carries the entry id and the text's length, never the text.
  - Purchase holds: `ADMIN_ORDER_PURCHASE_HOLD_SET` and `ADMIN_ORDER_PURCHASE_HOLD_LIFTED` (`metadata.inForce` distinguishes ending a hold from clearing a review flag with no hold in force). `SYSTEM_ORDER_PURCHASE_HOLD_SET` pauses checkout after repeated cancellations. `SYSTEM_ORDER_PURCHASE_HOLD_FLAGGED` flags an account for staff review without pausing it (paid cancellations).
- `declare module '@infrastructure/observability/audit'`: adds an `orders` entry to `AuditActionMap`, typed as the union of the action values.

## Relationships
The file has no imports. It only augments `@infrastructure/observability/audit`. The module's services, controller and tests are its neighbors, and the file doesn't reference them. They presumably use these action constants when writing audit records, but that isn't visible here.
- Services: `address.ts`, `billing.ts`, `cancel.ts`, `crud.ts`, `export.ts`, `override.ts`, `purchase-hold-records.ts`, `remove.ts` and `timeline.ts`.
- Controller: `src/modules/orders/controllers/get-order.ts`.
- Wiring: `module.ts`.
- Tests: `billing-address.test.ts`, `cancel.test.ts`, `create-audit.test.ts` and `delete-restore-audit.test.ts`.

## Notes
- The pattern follows `src/modules/account/audit.ts`. Each module declares its own actions and adds them to the shared union.
- The `admin.` and `system.` prefixes are used only when the actor is necessarily staff or the system. Otherwise the prefix is omitted and `actorRole` decides who acted.
- Several actions deliberately keep sensitive data (addresses, VAT numbers, note text, exported rows) out of `metadata`. They record only ids, lengths or counts.
