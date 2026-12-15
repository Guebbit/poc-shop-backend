---
source: src/modules/cart/tests/integration/stock.test.ts
source_sha256: 402a10d0c42350c1daf5ec9b349a4df7be04781c6e3ca065de5edcde85d4d246
context_sha256: 6372f7e1779f514e71be7b62ed791e286581eef36eb86e6dbc98d29a8e0269aa
generated_at: 2026-12-14T12:26:30.919816+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/stock.test.ts

## Purpose
Integration suite for the stock reservation model across the order lifecycle. Its invariant is that units leave the shop only once paid for. Between checkout and payment they are held (reserved), not sold, and can be recovered by cancel or an expiry sweep. Every case asserts `onHand` and `reserved` together. It runs against a real Mongo database, because the guarantees rely on conditional writes that a mock can't show.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `beforeEach`: calls `resetDomainEvents()` and `registerCheckoutModules([paymentsModule])`, so event subscriptions exist.
- `withoutWindow(body)`: runs `body` with `NODE_RESERVATION_TTL_MINUTES='0'` via `withEnvironmentOverrides`, so holds are already stale when the sweep reads them. It is scoped per test rather than set globally.
- `describe('checkout holds units without selling them')`: covers these cases:
  - A completed checkout leaves `onHand` unchanged and raises `reserved`.
  - An over-available cart is refused with 409 `CART_INSUFFICIENT_STOCK`. The error details list `productId`, `title`, `requested` and `quantityAvailable`. The cart survives, with `canIncrease: false` and `checkoutable: false`.
  - A product whose units are all held by another user is refused.
  - Every short line is named at once, and healthy lines are omitted.
  - A failed line releases holds that earlier lines already took.
  - Two concurrent checkouts for the last unit: exactly one succeeds. The loser is refused by the reserve's conditional write, not by the pre-flight check.
- `describe('a checkout that cannot keep its order')`: has an `afterEach` calling `jest.restoreAllMocks()`. Its first case checks that a refused hold writes no order and burns no order number, since the hold is taken before the order is written. The rest of this block is not shown.

## Relationships
- `src/modules/cart/services/index.ts` (`cartService`): the checkout entry points under test are `addItemById`, `orderConfirm` and `getForBadge`.
- `src/modules/cart/repository.ts` (`cartRepository`): `setShippingMethod(..., 'pickup')` prepares carts.
- `src/modules/orders/index.ts` (`orderService`), `src/modules/orders/repository.ts` and `src/modules/orders/tests/factories.ts`: the test imports `orderService`, plus `orderRepository`, `readOrder` and `countOrders` for checking order state. The `orders` module also reacts to `RESERVATION_EXPIRED`.
- `src/modules/inventory/index.ts` (`inventoryService`) and `src/modules/inventory/tests/factories.ts`: `forceStockLevel` and `removeLevel` set up stock states directly.
- `src/modules/addresses/tests/factories.ts`: `giveAddress` gives users an address so checkout can proceed.
- `src/kernel/events.ts`: `resetDomainEvents` resets subscriptions between tests.
- `src/kernel/outbox.ts`: provides `outboxEventModel` and `settleOutboxNudges`.
- `src/modules/payments/module.ts`: registered alongside the checkout modules in `beforeEach`.
- `src/infrastructure/adapters/logger.ts`: imported by the test.

## Notes
- The `orders` subscription to `RESERVATION_EXPIRED` is the only cross-module edge that travels as an event rather than a call. Without `registerCheckoutModules`, the sweep would release units but leave orders `pending`, and the expiry cases would silently assert only half the behaviour.
- The reservation TTL is read lazily on each reserve so tests can vary it. Leaving it at 0 globally would make every case expire mid-run.
- `jest.restoreAllMocks()` is needed because `clearMocks` clears call logs but keeps implementations in place.
- The concurrency test sorts the two outcomes and expects `[false, true]`. It uses `toEqual` on the error details to pin the line to exactly four fields.
