---
source: src/modules/cart/tests/integration/totals.test.ts
source_sha256: 40dac1bce776646fac56e1efd3eeda13d1c4a7fc5dd6921b6402a6545e1f8c21
context_sha256: ca6a242defa3ac2b571b89a8c294aca3dd5128ba6f1ca99b6ebb7468305898eb
generated_at: 2026-12-14T12:26:41.133183+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/totals.test.ts

## Purpose
Integration test that checks the cart's `totalPrice` is the same amount the order and payment intent will carry. It uses prices that would differ by a float epsilon if decimals were added directly (e.g. 0.56 + 5.00). The module doc says the amounts are summed in integer minor units and converted once (`orderTotal`).

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `describe('the cart total is the amount the order and the intent will carry')`: the single suite.
- `it.each` table of three cases, all with quantity 1 on standard shipping:
  - `0.56` gives `5.56`
  - `0.69` gives `5.69`
  - `1.06` gives `6.06`
- Each case runs this flow:
  1. Authenticate a user and give them an address.
  2. Create a product with `onHand: 10`.
  3. `POST /cart/items`, then `PUT /cart/shipping-method` with `standard`. Both expect 200.
  4. `GET /cart`.
  5. Run checkout via `checkoutAs(bearer)`, which must return 201.
  6. Assert that `checkout.body.totalPrice` and `cart.body.summary.totalPrice` both equal the expected string total.

## Relationships
- `tests/support/http.ts`: provides `api()` (the HTTP client used for requests) and `authenticateAs()` (returns `user` and `bearer`).
- `tests/support/checkout-as.ts`: `checkoutAs` performs the checkout for the bearer token.
- `tests/support/setup-test-db.ts`: `setupTestDb` sets up the DB lifecycle for the suite.
- `src/modules/addresses/tests/factories.ts`: `giveAddress` creates an address for the authenticated user.
- `src/modules/products/tests/factories.ts`: `createProduct({ price, onHand })` creates the product.
- `tests/support/api.ts`: it is a graph neighbor, but this file does not import it directly.

## Notes
- Totals are compared as strings, not numbers. The expected values imply the shipping cost is 5.00 for `standard`, though the file does not state that.
- Imports use the `@tests/...` and `@modules/...` path aliases.
