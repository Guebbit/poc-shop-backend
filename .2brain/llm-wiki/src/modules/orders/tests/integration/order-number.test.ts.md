---
source: src/modules/orders/tests/integration/order-number.test.ts
source_sha256: 33d0c0ea8d7e05a167284bf12d98b56a0ab13601c8c1db92574ce578616ca150
context_sha256: 7e33d15e6c5480cd8ef0180619c6eff8b984b51a6bbfaff10062c8fb90e8069e
generated_at: 2026-12-14T13:31:12.781106+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/order-number.test.ts

## Purpose
An integration test that checks the order number is published over real HTTP. It calls `GET /orders/{id}` and verifies that the response carries the order number that was stored when the order was created. The module doc says the invoice's own number-and-date block belongs to `invoicing` and is tested in `src/modules/invoicing/tests/unit/emails.test.ts`, not here.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `describe('GET /orders/{id} — the order number on the response')`: the only suite.
- Test `publishes the order number frozen at creation`:
  - Authenticates as `admin` with `authenticateAs('admin')`, which returns `{ bearer, user }`.
  - Creates a product with `createProduct()`.
  - Creates an order for that user with one item, `toOrderItem(product, 1)`, and a fixed `orderNumber` of `'2026-000041'`.
  - Sends `GET /orders/<order._id>` with the `Authorization` header set to the bearer token.
  - Expects status `200` and `response.body.orderNumber` equal to `'2026-000041'`.

## Relationships
- `tests/support/contract.ts`: imported for its side effects, as `@tests/contract`. The file doesn't show what it does.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.
- `tests/support/http.ts`: provides `api` (the request builder) and `authenticateAs`.
- `src/modules/products/tests/factories.ts`: provides `createProduct`.
- `src/modules/orders/tests/factories.ts`: provides `createOrder` and `toOrderItem`.
- `tests/support/api.ts`: not imported directly in this file.

## Notes
- The test passes `orderNumber` explicitly to the factory. It therefore tests that the stored number is returned as-is, not how numbers are generated.
- The `@tests/*` and `@modules/*` path aliases are used for imports.
