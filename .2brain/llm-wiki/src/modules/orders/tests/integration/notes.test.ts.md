---
source: src/modules/orders/tests/integration/notes.test.ts
source_sha256: 49c3512c0f3e934e0c0eaa74876f3f0cafafccd773b8d3aab4a5212030825be1
context_sha256: e8d7e0d2dffabc4666d9d0896fc4ff04345ef589dd26cacd28655110104c9b57
generated_at: 2026-12-14T13:30:59.274810+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/notes.test.ts

## Purpose
Integration tests for staff notes on an order (`POST` and `DELETE /orders/{id}/timeline/notes`). They run over real HTTP and real Mongo. They check that a note is a staff-only timeline row, that its text is encrypted at rest, and that the text is removed by retention, erasure and staff withdrawal. They also check that the note shows up in the buyer's data export and that audit events record it without its text.

## Key elements
- **Audit mock**: `jest.mock` replaces `@infrastructure/observability/audit` with `auditPortMock()` from `@tests/ports`. `setupTestDb()` sets up the DB, and an `afterEach` calls `resetDomainEvents()`.
- **`NOTE`**: a constant note text containing a phone number, so the redaction checks have personal data to look for.
- **`seed()`**: creates a signed-in buyer, a product and a paid order. It also creates an admin bearer, and returns `{ user, order, orderId, buyer, staff }`.
- **`leaveNote` / `leaveStatus` / `writeNote` / `deleteStatus`**: HTTP helpers. They post a note, return only the status, return the `Location` header, and delete by location.
- **`POST` suite**:
  - It checks for 201 with a `note_added` entry whose audience is `staff`, plus a `Location` header.
  - It checks that staff see the note in the timeline and the buyer sees nothing of it.
  - It checks that the raw collection holds no plaintext.
  - It checks that moving a row to another order makes `readTimeline` throw, because the order id is part of the associated data.
  - It checks that the export carries the note without `actor`.
  - It checks that the audit event carries only `metadata.length`.
  - It checks a 403 for a caller without `update:Order`, with nothing written.
  - It checks a 404 for an unknown order and a 422 for empty text or text over 2000 characters.
- **"life after it is written" suite**:
  - The text is dropped by `orderService.scrubTimelineText()` once `NODE_ORDER_EVENT_TEXT_RETENTION_DAYS` has passed.
  - The text is dropped by `anonymizeDueOrders()` after the buyer's scheduled erasure.
  - In both cases the row is kept.
- **`DELETE` suite**:
  - It checks a 204 that unsets the text but keeps the row, in both the timeline and the export.
  - It checks that the deletion audit event carries only the text length.
  - It checks a 404 on a repeat delete, for a non-note row, and for a note under another order.
  - It checks a 403 for a caller without `update:Order`.

## Relationships
- **Test support** (`tests/support/*`): `http` provides `api`, `authenticateAs` and `authenticateAsRole`. `ports` provides `observePort` and the audit mock. `environment` provides `setEnvironment`. `checkout-modules` provides `registerCheckoutModules`, and `callers` provides `asAdmin`. `setupTestDb` is imported from `@tests/setup-test-db`.
- **Factories**: `../factories` provides `createOrder`, `toOrderItem`, `timelineOf`, `markOrderPaidAt` and `forceOrderStatus`. The products factories provide `createProduct`. The users factories provide `eraseAsScheduled`.
- **Orders module**:
  - `orderService` is used for `readTimeline`, `collectTimelineOf`, `scrubTimelineText` and `anonymizeDueOrders`.
  - `orderEventModel` is used for direct raw-collection reads and edits.
  - `ordersAuditActions` supplies the `ADMIN_ORDER_NOTE_ADDED` and `ADMIN_ORDER_NOTE_DELETED` action names.
- **Other**: `emitAuditEvent` from the observability audit port is observed. `resetDomainEvents` comes from `@kernel/events`, and `OrderStatus` from `@types`.

## Notes
- The audit module is replaced by a mock rather than spied on. The file points to `tests/support/ports.ts` for the reason.
- The erasure test registers the checkout modules. It back-dates payment by about 10 years and forces the order to `canceled`, so the erasure's claim window is over.
- Doc reference: `docs/modules/orders.md#the-timeline`.
