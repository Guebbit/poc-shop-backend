---
source: src/modules/cart/tests/integration/checkout-expected-total.test.ts
source_sha256: 8089279b12d7aebae4e4c1b644f002020522faad67b74b85829371f45713c1f2
context_sha256: c6b403a5864ed8694d48db9bac7dc554a7961764135b5f83c463d382ff8101d9
generated_at: 2026-12-19T11:24:50.590520+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/checkout-expected-total.test.ts

## Purpose
Integration test suite for `POST /cart/checkout` and its `expectedTotal` field. The checkout must refuse to charge any total other than the one the buyer was shown. A price, shipping cost or basket contents can change between the cart screen and "Place order", and a price change does not bump the cart's version. The suite asserts the invariant: a refused checkout leaves no order, no held stock and the cart unchanged, and the refusal carries both totals so the UI can show the new one.

## Key elements
- `shopperWith(price, quantity = 2)` is a local helper. It authenticates a user, gives them an address, creates a product (`onHand: 10`), adds `quantity` units through `POST /cart/items`, and sets shipping to `pickup` (free) through `PUT /cart/shipping-method`. It returns `{ bearer, product }`.
- `setupTestDb()` and `beforeEach(seedStartingRates)` set up the DB and the starting tax rates.
- The `describe` block covers these cases:
  - **Match:** a matching total gives 201 with `totalPrice` `'20.00'`.
  - **Price moved:** a price change after the cart was read gives 409 `CART_TOTAL_CHANGED`. The `details` carry `expected` (20.00 EUR) and `actual` (24.00 EUR).
  - **Nothing left behind:** after a refusal there are 0 orders, `reserved: 0`, and the cart still has its item.
  - **Confirming the new total:** naming the `actual` total from the 409 places the order (201, `'24.00'`).
  - **Wrong currency:** the same amount in USD is refused with 409.
  - **Basket changed:** a line added after the screen was read gives 409, with `actual.amount` `'30.00'`.
  - **Spelling:** `'20'` and `'20.00'` are accepted as the same amount.
  - **Too many decimals:** `'20.005'` gives 422 with `details.field` `expectedTotal.amount`.
  - **Missing total:** a missing `expectedTotal` gives 422.
  - **Malformed totals:** an `it.each` over malformed totals gives 422. These are a negative amount, a numeric amount, `EURO`, lowercase `eur`, and a missing currency.
  - **Stock first:** the stock check comes before the price check. A line that is short on stock gets 409 `CART_INSUFFICIENT_STOCK`, not a price refusal.

## Relationships
- `@tests/http` (`tests/support/http.ts`) provides `api()` (HTTP requests) and `authenticateAs`, used to create users and bearer tokens.
- `@tests/checkout-as` (`tests/support/checkout-as.ts`) provides `checkoutAs(bearer, { expectedTotal })` and `shownTotal(bearer)`, which reads the total the cart currently shows.
- `@tests/setup-test-db` provides `setupTestDb`.
- `@tests/callers` provides `testCallerContext`, passed to the service calls.
- `@modules/products` (`src/modules/products/index.ts`) provides `productService`, whose `updateById` changes a price mid-flow.
- `@modules/inventory` (`src/modules/inventory/index.ts`) provides `inventoryService`, whose `adjust` cuts stock for the stock-first case.
- The test factories supply the fixtures. `giveAddress` comes from addresses, `createProduct` and `countersOf` from products, `countOrders` from orders, and `seedStartingRates` from tax-rules.

## Notes
- The tests check HTTP status, error `code` and `details`. The money shape is `{ amount: string, currency }`, and `amount` is compared by minor units, not by string.
- Malformed input gives 422 (an input mistake). A valid total that no longer matches gives 409 (the cart moved).
- Prices change through `productService` directly, not through the API, so the cart's version is untouched.
