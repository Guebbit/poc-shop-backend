---
source: tests/integration/concurrency/cart-races.test.ts
generated_at: 2026-12-14T15:34:53.638050+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/concurrency/cart-races.test.ts

## Purpose
Integration tests that fire parallel HTTP requests at the cart and checkout endpoints to check that they stay consistent under concurrency. It covers two labelled races. **R2** is double checkout: parallel `POST /cart/checkout` calls used to each create an order from the same cart, charging the customer twice. This is closed by `clearLinesIfUnchanged`, which empties the cart conditionally on the `__v` it was read at, inside the order's transaction. **R3** is the cart upsert retry in `src/modules/cart/repository.ts`, which was correct but had no tests. The R3 cases are described as the tests that were missing, and the reference the R2 fix was modelled on.

## Key elements
- **`R3 — concurrent writes of the SAME product`**: `RACE_SIZE` parallel `POST /cart/items` calls for one product. Expects every call to return 200, one cart document, one line, and a quantity of `RACE_SIZE`. It sets `NODE_CART_LINE_MAX_QUANTITY` to `RACE_SIZE` through `withEnvironmentOverrides`, so the per-line ceiling doesn't refuse the last adds.
- **`R3 — concurrent adds of DIFFERENT products`**: `RACE_SIZE` adds of distinct products. Expects one cart with `RACE_SIZE` lines and unique product ids. The header says only this case can catch a regression in the `$ne`-in-filter guard.
- **`R3 — concurrent quantity writes to the same line`**: parallel `PATCH /cart/items/:id` calls in set mode. Expects one cart, one line, and a final quantity that is one of the values sent.
- **`R2 — concurrent checkouts of one cart`**: sets up a user, an address, a product, a quantity-2 line and the `pickup` shipping method, then races `checkoutAs(bearer)`. The visible cases assert:
  - exactly one order exists;
  - one success (200 or 201) and `RACE_SIZE - 1` responses of 409;
  - the cart ends empty;
  - only one order is committed, and it holds the full quantity (3);
  - a final case about the loser's stock hold being given back. The header says `placeOrder` returns it when the transaction aborts. The case is cut off in the visible content.
- Helpers from `@tests/race`: `raceN`, `RACE_SIZE`, `countStatus` and `expectNoServerErrors`.
- `setupTestDb()` is called at module level.

## Relationships
- **`src/modules/cart/repository.ts`**: holds the upsert and retry logic that the R3 cases exercise. `cartRepository` is imported.
- **`src/modules/cart/model.ts`** and **`src/modules/orders/model.ts`**: `cartModel` and `orderModel` are queried directly to assert persisted state, such as cart counts, lines, and order counts and contents.
- **`src/modules/cart/services/index.ts`** (`cartService`), **`src/modules/products/index.ts`** (`productService`) and **`src/modules/products/services/index.ts`**: imported as part of the checkout and stock-hold flow.
- **`src/modules/products/tests/factories.ts`**, **`src/modules/users/tests/factories.ts`**, **`src/modules/addresses/tests/factories.ts`** and **`src/modules/orders/tests/factories.ts`**: provide the fixtures `createProduct`, `countersOf`, `createUser`, `giveAddress`, `countOrders` and `readOrder`.
- **`src/kernel/outbox.ts`** and **`src/kernel/events.ts`**: `outboxEventModel`, `relayOutbox`, `settleOutboxNudges` and `resetDomainEvents` are imported. The header says the loser's `order.created` event is never committed.
- **`src/modules/webhooks/module.ts`**, **`src/modules/webhooks/repository.ts`** and **`src/modules/webhooks/secrets.ts`**: the webhook module, the subscription and delivery repositories and `mintRingSecret` are imported. The visible portion doesn't show how they are used.

## Notes
- Cases 3 and 4 (same-product and different-product adds) look alike but test different things. A single-product race can't expose a duplicated line, so only the multi-product race validates the `$ne`-in-filter design.
- `RACE_SIZE` is a tunable knob. Cases that depend on it, such as the line-quantity ceiling and stock `onHand`, are sized from it.
- The loser's order is checked directly in the collection. The header says "one cart emptied" alone would pass even if N orders were committed.
- Several imports (`cartService`, `productService`, `countersOf`, `relayOutbox`, the webhook helpers and others) are not used in the visible portion. They are presumably used in the cut-off cases.
