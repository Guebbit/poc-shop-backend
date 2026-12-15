---
source: src/modules/orders/audit.ts
source_sha256: 8060aa8995313ce5ceffca83e2ae172f4a16408b100bfb57aebbf8fe55721653
context_sha256: af551208d173695ee1e41628e0134d0697f3c7b4ece4eb6c2b2e5951b6908b0e
generated_at: 2026-12-15T06:18:47.669447+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/audit.ts

## Purpose
Declares the audit actions the orders module emits. It uses module augmentation instead of a shared enum, so the module owns its own vocabulary. Action names carry no `admin.`/`user.` prefix by default, because `actorRole` on each audit record already says who acted. For example, `order.created` is used for both admin writes and customer checkouts. The file is separate from the `cartCheckoutTotal`/`orderCreatedTotal` metrics, which count route requests and not audit-trail orders.

## Key elements
- `ordersAuditActions`: a `const` object mapping constant names to action strings.
  - **Lifecycle:** `ORDER_CREATED`, `ORDER_UPDATED`, `ORDER_DELETED`, `ORDER_RESTORED`.
  - **Cancel:** `ORDER_CANCELED` is the one order write a customer performs. Its metadata carries `cause`, `refund` and `paid`.
  - **Override:** `ORDER_STATUS_OVERRIDDEN` marks an admin skipping or correcting the normal lifecycle. Its metadata carries mode/from/to/reason.
  - **Staff reads and exports:** `ADMIN_ORDER_VIEWED` (the wide read of someone else's order) and `ADMIN_ORDERS_EXPORTED` (metadata holds the filter and row count, never a row).
  - **Staff corrections:** `ADMIN_ORDER_ADDRESS_CORRECTED` and `ADMIN_ORDER_BILLING_CORRECTED`. Metadata never includes the address or the VAT number.
  - **Notes:** `ADMIN_ORDER_NOTE_ADDED` and `ADMIN_ORDER_NOTE_DELETED`. Metadata holds the entry id and the text's length, never the text.
  - **Purchase holds:**
    - `ADMIN_ORDER_PURCHASE_HOLD_SET` and `ADMIN_ORDER_PURCHASE_HOLD_LIFTED`. The lift action also covers clearing a review flag when no hold is in force, and `metadata.inForce` distinguishes the two cases.
    - `SYSTEM_ORDER_PURCHASE_HOLD_SET` (automatic pause after repeated cancellations) and `SYSTEM_ORDER_PURCHASE_HOLD_FLAGGED` (flags an account for staff review without pausing it, e.g. after paid cancellations).
- `AuditActionMap` augmentation: adds an `orders` key to the interface in `@infrastructure/observability/audit`. Its type is the union of the values of `ordersAuditActions`, which registers them in the app-wide audit action union.

## Relationships
The neighbor files are the likely emitters and verifiers of these actions. The file itself imports nothing, so these links come from the action names and the file names.
- Services: `src/modules/orders/services/address.ts`, `billing.ts`, `cancel.ts`, `crud.ts`, `override.ts`, `purchase-hold-records.ts`, `remove.ts`, `timeline.ts`.
- Controller: `src/modules/orders/controllers/get-order.ts`.
- Module: `src/modules/orders/module.ts`.
- Integration tests: `billing-address`, `cancel`, `create-audit`, `delete-restore-audit` and `export`, under `src/modules/orders/tests/integration/`.

The file augments `@infrastructure/observability/audit`. Its header comment says the declaration pattern follows the account module's audit file.

## Notes
- Prefixes mark where an action is performed: `admin.` for staff-only operations and `system.` for automated shop rules with nobody at the keyboard. The lifecycle and cancel actions are unprefixed on purpose.
- Metadata for the address, billing and note actions is documented as privacy-conscious. It records ids and lengths, not content.
- Some entries use `/* */` comments and others use `/** */`. This is only a doc-comment style difference and has no runtime effect.
