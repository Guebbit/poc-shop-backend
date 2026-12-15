---
source: src/modules/orders/tests/integration/billing-address.test.ts
source_sha256: c7494115b024dcc3f56a92ea02b75887a0a86089d1f877a06a65c8206351bd69
context_sha256: ba1993245dfb8726799a6b47238abc913f9e122f853e4e9eeb3d5c0bbe238be9
generated_at: 2026-12-14T13:29:14.175460+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/billing-address.test.ts

## Purpose
Integration test suite for `PUT /orders/{id}/billing-address`, the staff action that corrects who an order is invoiced to. It checks that the address and VAT number are replaced and stored encrypted, that the timeline and audit log record who made the change but not what the address was, that an outbox event is announced for `invoicing`, and that the change is refused once retention has erased the order's personal data. What `invoicing` does with the event is tested in that module.

## Key elements
- `BEFORE` / `AFTER`: fixture addresses. `BEFORE` is the original address (Mario Rossi). `AFTER` is the same address with the name changed to "Rossi Srl" and a VAT number added.
- `seedPaidOrder(billingAddress?)`: signs up a regular user, creates a product, and creates a `paid` order. It uses `BEFORE` as the billing address by default, or none if `undefined` is passed. It returns the order and the buyer's bearer token.
- `putBilling(orderId, bearer, body = AFTER)`: sends the PUT request as the given bearer.
- `jest.mock('@infrastructure/observability/audit', ...)`: replaces the audit port with `auditPortMock()` from `@tests/ports`. It is replaced, not spied on.
- `setupTestDb()`: sets up the test database.
- Test cases cover:
  - Replacement with encryption. The raw Mongo document contains neither the new name nor the VAT number, and the timeline shows `billing_corrected` without "Rossi".
  - Whole-address replacement. Omitting the VAT number removes it.
  - One `order.billing_corrected` outbox row, with payload `{ orderId }`.
  - Idempotency. Repeating the same address returns 200 and adds no new event, timeline entry, or audit call.
  - One audit event for the billing-corrected admin action with `targetType: 'order'`, and no address or VAT data in it.
  - The buyer sees the new address but no timeline row about the change.
  - An order with no billing address can be given one.
  - `actions.correctBilling` is `true` for staff and `false` for the buyer.
  - A 409 `ORDER_BILLING_LOCKED` once the order is anonymized, with nothing written.
  - A 403 for the buyer.

## Relationships
- `tests/support/setup-test-db.ts`, `tests/support/http.ts` (`api`, `authenticateAs`, `authenticateAsRole`), and `tests/support/ports.ts` (`observePort`, `auditPortMock`) supply the test infrastructure. The file's imports use the `@tests/...` aliases for these.
- `src/modules/products/tests/factories.ts` (`createProduct`) and `src/modules/orders/tests/factories.ts` (`createOrder`, `toOrderItem`) build the fixtures.
- `src/infrastructure/observability/audit.ts`: its `emitAuditEvent` is mocked and observed to assert on audit calls.
- `src/modules/orders/audit.ts`: provides the audit action constants, used to filter audit calls for the billing-corrected admin action.
- `src/kernel/outbox.ts`: `outboxEventModel` is queried to verify the billing-corrected outbox events.
- `src/modules/orders/model.ts`: `orderModel` is used to read the raw stored document and to simulate retention erasure.
- `src/modules/orders/domain/anonymization.ts`: `ANONYMIZED_EMAIL` is set on the order to simulate erasure.
- `src/types/index.ts`: provides the order status enum used when seeding orders as paid.
- `tests/support/api.ts` is listed as a graph neighbor, but the file doesn't import it directly.

## Notes
- Erasure is simulated by directly updating the order with `ANONYMIZED_EMAIL` and unsetting `billingAddress`. The retention job itself is not run.
- Encryption is checked by stringifying the raw document from `orderModel.collection.findOne`, which bypasses the model layer, and asserting the plaintext is absent.
- In the idempotency test, the audit spy is attached after the first PUT, so only the repeat call is observed.
