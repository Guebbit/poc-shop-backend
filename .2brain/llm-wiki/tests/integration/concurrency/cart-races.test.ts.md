---
source: tests/integration/concurrency/cart-races.test.ts
source_sha256: d6bef6b07133867438310201ae53fd4a113e5fc6653b5b2e90c8cfbf4d3989ad
context_sha256: 803004dbeac6b22b44f44591fc20c861ab52f6e4d448549e190ed240ed5aa0ea
generated_at: 2026-12-19T12:34:46.549637+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/concurrency/cart-races.test.ts

## Purpose
Integration tests that fire parallel HTTP requests at the cart and checkout endpoints to verify they stay correct under concurrency. They cover two race classes. **R2** is double checkout: two parallel `POST /cart/checkout` calls used to each create an order from the same cart, so the customer was charged twice. It is closed by `clearLinesIfUnchanged`, a conditional cart write keyed on the `__v` the cart was read at. **R3** is the cart upsert retry in `src/modules/cart/repository.ts`. That retry was documented but untested, so these cases are the missing coverage. No fix is made for R3.

## Key elements
- **`R3 — concurrent writes of the SAME product`**: `RACE_SIZE` parallel `POST /cart/items` calls for one product. Expects every call to return 200, one cart document, one line, and `quantity === RACE_SIZE`. It sets `NODE_CART_LINE_MAX_QUANTITY` to `RACE_SIZE` through `withEnvironmentOverrides` so the per-line ceiling doesn't reject the last adds.
- **`R3 — concurrent adds of DIFFERENT products`**: `RACE_SIZE` distinct products added in parallel. Expects one cart, `RACE_SIZE` lines, and unique product ids. Only this case catches a regression in the `$ne`-in-filter guard, which would show up as a duplicated line.
- **`R3 — concurrent quantity writes to the same line`**: parallel `PATCH /cart/items/:productId` calls in set mode. Expects no 5xx errors, one cart, one line, and a final quantity that is one of the values sent.
- **`R2 — concurrent checkouts of one cart`**: sets up a user, an address, a product and a `pickup` shipping method, then races `checkoutAs(bearer)`. The cases assert:
  - exactly one order exists;
  - one success (200 or 201) and `RACE_SIZE - 1` responses of 409;
  - the cart is emptied;
  - no order is left behind by a loser, and the surviving order holds the whole cart (quantity 3);
  - a loser's product hold is given back instead of leaking. The `reserveForOrder` hold is released when `placeOrder`'s transaction aborts. The visible part of this test is cut off.
- Setup: `setupTestDb()` and a `beforeEach(seedStartingRates)`.
- Helpers from `@tests/race`: `raceN`, `RACE_SIZE`, `countStatus`, `expectNoServerErrors`.

## Relationships
- **Models:** `src/modules/cart/model.ts` (`cartModel`) and `src/modules/orders/model.ts` (`orderModel`) are queried directly to assert persisted state.
- **Factories:** `src/modules/products/tests/factories.ts` (`createProduct`, `countersOf`), `src/modules/users/tests/factories.ts` (`createUser`), `src/modules/addresses/tests/factories.ts` (`giveAddress`), `src/modules/orders/tests/factories.ts` (`countOrders`, `readOrder`), and `src/modules/tax-rules/tests/factories.ts` (`seedStartingRates`).
- **Services and repositories:** the file also imports `cartService` (`src/modules/cart/services/index.ts`), `productService` (`src/modules/products/index.ts`), `webhooksModule` (`src/modules/webhooks/module.ts`), and `webhookSubscriptionRepository` and `webhookDeliveryRepository` (`src/modules/webhooks/repository.ts`). Their use falls in the part of the file that isn't shown.
- **Kernel:** `src/kernel/outbox.ts` (`outboxEventModel`, `relayOutbox`, `settleOutboxNudges`) and `src/kernel/events.ts` (`resetDomainEvents`) are imported. The visible cases don't use them. The header comment says a losing checkout's order-created event is never committed.
- **`src/modules/cart/repository.ts`:** `cartRepository` is imported, and this file is the code under test for R3. It carries each condition in the filter and retries duplicate keys within a three-attempt budget.

## Notes
- Cases 3 and 4 look alike but test different things. Only the multi-product race can show the "one product on two lines" failure.
- The R2 tests assert 409 for losers, not just a single order, and a separate test checks that no extra order was committed. Without the transaction, "cart emptied once" could pass while N orders existed.
- The checkout helpers (`checkoutAs`, `registerCheckoutModules`) and the caller context come from `@tests/*`.
