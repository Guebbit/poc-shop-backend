---
source: src/modules/orders/tests/integration/order-tax-fields.test.ts
source_sha256: 408df5c678258fc0fbcdbe158d96cc29f8ca0fd64cd1b2419bd568ef52457d99
context_sha256: 7e33d15e6c5480cd8ef0180619c6eff8b984b51a6bbfaff10062c8fb90e8069e
generated_at: 2026-12-14T13:31:19.717724+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/order-tax-fields.test.ts

## Purpose
Integration test for the VAT fields returned by `GET /orders/{id}`. It checks that an order's response includes a VAT breakdown on each line and at the order level. The invoice document's own VAT table is out of scope. The module doc says that belongs to `invoicing` (see `src/modules/invoicing/tests/unit/emails.test.ts`).

## Key elements
- `taxedLine(productId, price, taxRate)` builds an order-line fixture with a frozen product snapshot (`id`, `title: 'Taxed Product'`, `price`, `taxRate`) and `quantity: 2`. Its doc comment says it mimics what `freezeOrderLines` produces at checkout.
- `setupTestDb()` is called at module level to set up the test database.
- Test `publishes netTotal/taxTotal and every line tax field`:
  - Authenticates as `admin`, creates a product and creates an order with one line (price `'19.90'`, rate `0.22`).
  - Calls `GET /orders/:id` with the bearer token.
  - Expects status 200.
  - Expects `items[0].product.taxRate` to be `0.22`, `items[0].taxAmount` to be `'7.18'` and `items[0].netAmount` to be `'32.62'`.
  - Expects order-level `netTotal` to be `'32.62'` and `taxTotal` to be `'7.18'`.

## Relationships
- `@modules/products/tests/factories` provides `createProduct`, used to get a real product `_id` for the line.
- `@modules/orders/tests/factories` provides `createOrder(user, lines)`, which persists the order under test.
- `@tests/http` provides `api()` (the request client) and `authenticateAs(role)`, which returns `{ bearer, user }`.
- `@tests/setup-test-db` provides `setupTestDb`, which handles database lifecycle for the suite.
- `@tests/contract` is imported only for its side effects. The file doesn't show what it does.
- `tests/support/api.ts` is a listed graph neighbor, but this file doesn't import it directly.

## Notes
- Amounts are asserted as strings with two decimals (`'7.18'`, `'32.62'`), while `taxRate` is a number.
- The expected values are consistent with 19.90 × 2 = 39.80 gross split at a 22% rate. That means `price` is treated as VAT-inclusive, so `netAmount` is the net portion and `taxAmount` the VAT portion. This is inferred from the numbers and isn't stated in the file.
- Only a single-line order with one rate is covered.
