---
source: tests/integration/concurrency/cart-races.test.ts
generated_at: 2026-12-15T06:39:11.201300+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/concurrency/cart-races.test.ts

## Purpose
Integration tests that fire parallel HTTP requests at the cart and checkout endpoints to check that they stay consistent under concurrency. It covers two items named in the header comment. **R2** is a double-checkout bug, where parallel `POST /cart/checkout` calls each created an order and charged the customer twice. It is closed by `clearLinesIfUnchanged`, which empties the cart conditionally on the `__v` it was read at, inside the order's own transaction. **R3** is the cart upsert retry in `src/modules/cart/repository.ts`, which had no tests. The R3 cases add the missing coverage and nothing is fixed there.

## Key elements
- **`R3 — concurrent writes of the SAME product`**: `RACE_SIZE` parallel `POST /cart/items` for one product.
  - Every request must return 200.
  - There must be one cart, with one line, whose quantity is `RACE_SIZE`.
  - It sets `NODE_CART_LINE_MAX_QUANTITY` to `RACE_SIZE` via `withEnvironmentOverrides`, so the per-line ceiling doesn't turn the last adds into refusals.
- **`R3 — concurrent adds of DIFFERENT products`**: `RACE_SIZE` distinct products added in parallel.
  - It expects one cart with `RACE_SIZE` lines, each product appearing once.
  - The header says this is the case that catches a regression in the `$ne`-in-filter design. A single-product race can't tell a broken design from a working one.
- **`R3 — concurrent quantity writes to the same line`**: parallel `PATCH /cart/items/:productId` calls with different quantities. The final quantity must be one of the values sent, and there must be one cart with one line.
- **`R2 — concurrent checkouts of one cart`**: sets up a user with an address, a product, a cart line (quantity 2 or 3) and the `pickup` shipping method, then races `checkoutAs(bearer)`. The visible cases assert that:
  - exactly one order exists;
  - one request succeeds (200 or 201) and the rest get 409;
  - the cart is emptied;
  - the surviving order holds the whole cart (quantity 3);
  - the file also has a case that losing requests give their stock hold back instead of leaking it on the product. The visible part of the file cuts off partway through this case.

## Relationships
- **Test helpers** (`@tests/http`, `@tests/race`, `@tests/checkout-as`, `@tests/setup-test-db`, `@tests/environment`):
  - `api` and `authenticateAs` drive requests.
  - `raceN`, `RACE_SIZE`, `countStatus` and `expectNoServerErrors` run and check the races.
  - `setupTestDb()` provisions the database.
- **`src/modules/cart/model.ts`, `src/modules/orders/model.ts`**: `cartModel` and `orderModel` are queried directly to assert the final state, such as cart and line counts and order counts.
- **Factories** (`src/modules/products/tests/factories.ts`, `src/modules/users/tests/factories.ts`, `src/modules/addresses/tests/factories.ts`, `src/modules/orders/tests/factories.ts`): `createProduct`, `createUser`, `giveAddress`, `countersOf`, `countOrders` and `readOrder` set up and inspect data.
- **`src/modules/cart/repository.ts`**: this is the code under test (the upsert retry and conditional cart write), reached through HTTP. `cartRepository` is also imported, along with `cartService` from `src/modules/cart/services/index.ts`.
- **Products module** (`src/modules/products/index.ts`, `src/modules/products/services/index.ts`): `productService` is imported, and hold and stock assertions rely on it.
- **`src/kernel/outbox.ts`, `src/kernel/events.ts`**: `outboxEventModel`, `relayOutbox`, `settleOutboxNudges` and `resetDomainEvents` are imported. The header refers to the loser's `order.created` event never being committed.
- **Webhooks module** (`src/modules/webhooks/module.ts`, `src/modules/webhooks/repository.ts`, `src/modules/webhooks/secrets.ts`): subscription and delivery repositories, `mintRingSecret` and `webhooksModule` are imported. This is probably for event-delivery checks later in the file, which the visible part doesn't show.
- **Other test helpers**: `registerCheckoutModules` and `testCallerContext` are imported from `@tests/checkout-modules` and `@tests/callers`.

## Notes
- The header says cases 3 and 4 (same product vs. different products) are deliberately different, so don't merge them.
- The quantity-write test uses `set` mode so the writes really conflict. It asserts membership in the sent values, not which write wins.
- The R2 invariants are written to catch an "N orders in the collection" bug even when the cart looks emptied once. The loser's order must never be committed.
