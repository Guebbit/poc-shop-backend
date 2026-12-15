---
source: src/modules/cart/tests/integration/checkout-expected-total.test.ts
source_sha256: 9c286c47947585f4cc69e2e8c9255594a98b9c8c9264a6580a2c5a880c1fefa7
context_sha256: 0011278e495164900d7aa7a66198e1d10b3e9fed6f9726d9ad7a2cc29f44e848
generated_at: 2026-12-14T12:23:21.571159+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/checkout-expected-total.test.ts

## Purpose
Integration tests for `POST /cart/checkout` and its `expectedTotal` field, the total the buyer was shown. Checkout must refuse to charge any other total, because a price, shipping cost or the basket can change between the cart screen and "Place order". A price change does not bump the cart's version. The tests assert that a refused checkout leaves nothing behind (no order, no held stock, the cart unchanged) and that the refusal carries both totals.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `shopperWith(price, quantity = 2)`: local helper. It authenticates a `user` and gives them an address. It then creates a product with `onHand: 10`, adds `quantity` units to the cart via `POST /cart/items`, and sets shipping to `pickup` (free) via `PUT /cart/shipping-method`. It returns `{ bearer, product }`.
- Test cases in the `describe` block:
  - **Happy path:** a matching total gives 201 with `totalPrice` `'20.00'`.
  - **Price moved after the cart was read:** 409 `CART_TOTAL_CHANGED`. `details` holds `expected` (20.00 EUR) and `actual` (24.00 EUR).
  - **No side effects on refusal:** no orders, `reserved: 0` on the product counters, and the cart still has its item.
  - **Confirming the new total:** naming the `actual` total from the 409 places the order (201, `'24.00'`).
  - **Wrong currency:** the same amount in USD gets 409.
  - **Basket changed:** a line added after the screen was read gives 409, with `actual.amount` `'30.00'`.
  - **Spelling:** `'20'` and `'20.00'` are accepted as the same minor units.
  - **Too many decimal places:** `'20.005'` EUR gives 422, with `details.field` `expectedTotal.amount`.
  - **Missing `expectedTotal`:** 422.
  - **Malformed totals:** a `it.each` over negative, numeric, `EURO`, lowercase `eur`, and missing-currency inputs, all 422.
  - **Stock checked first:** a line short on stock gets 409 `CART_INSUFFICIENT_STOCK`, even though the price also changed.

## Relationships
- `@tests/http` (`tests/support/http.ts`): provides `api()` (HTTP client) and `authenticateAs()` (user and bearer token).
- `@tests/checkout-as` (`tests/support/checkout-as.ts`): provides `checkoutAs(bearer, { expectedTotal })` and `shownTotal(bearer)`, which reads the total the cart screen shows.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): DB lifecycle setup.
- `@tests/callers` (`tests/support/callers.ts`): `testCallerContext`, passed to service calls.
- `@modules/addresses/tests/factories`: `giveAddress(userId)`.
- `@modules/products/tests/factories`: `createProduct` and `countersOf`, which reads stock counters such as `reserved`.
- `@modules/orders/tests/factories`: `countOrders`.
- `@modules/products` (`src/modules/products/index.ts`): supplies `productService`, used to change a product's price mid-flow.
- `@modules/inventory` (`src/modules/inventory/index.ts`): supplies `inventoryService`, used to reduce stock by 9 with reason `'stocktake'`.

## Notes
- Currency is `EUR` throughout. The 422 cases are input-validation errors, distinct from the 409 "cart moved" refusals.
- Stock insufficiency takes precedence over a total mismatch.
