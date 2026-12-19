---
source: src/modules/cart/tests/integration/stock.test.ts
source_sha256: 98e3a3d480a721c7d55bbca3615af0e3163b6afa853d43a0421a2898fffad557
context_sha256: 6372f7e1779f514e71be7b62ed791e286581eef36eb86e6dbc98d29a8e0269aa
generated_at: 2026-12-19T11:27:22.108617+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/stock.test.ts

## Purpose
Integration suite for the stock reservation model across the order lifecycle. Its core invariant is that units leave the shop only once paid for. Between checkout and payment they are held (`reserved`), not sold, and a cancel or expiry sweep can recover them. Each case asserts `onHand` and `reserved` together. The suite runs against real Mongo because the guarantees rely on conditional writes that a mock can't show.

## Key elements
- **`setupTestDb()` and `beforeEach(seedStartingRates)`**: set up the test DB and seed tax rates.
- **`beforeEach` module registration**: calls `resetDomainEvents()` and `registerCheckoutModules([paymentsModule])`. This makes sure the `orders` module's subscription to `RESERVATION_EXPIRED` exists. Without it, an expiry sweep would release units but leave the orders `pending`.
- **`withoutWindow(body)`**: runs `body` with `NODE_RESERVATION_TTL_MINUTES=0` through `withEnvironmentOverrides`, so holds are already stale when the sweep reads them. The override is scoped because the TTL is read lazily on each reserve.
- **`describe('checkout holds units without selling them')`**: the cases visible here are:
  - A completed checkout reserves the units and leaves `onHand` unchanged (`onHand: 10, reserved: 3, available: 7`).
  - An over-available cart is refused with status 409 and `CART_INSUFFICIENT_STOCK`. The error details give `productId`, `title`, `requested` and `quantityAvailable`. No counters move, and the cart survives with `canIncrease: false` and `checkoutable: false`.
  - A product whose units are all held by another user is refused.
  - All short lines are reported at once, and healthy lines are left out.
  - A failed line releases the holds that earlier lines already took.
  - Two concurrent checkouts can't share the last unit. Exactly one succeeds, and the loser gets the shortfall from the reserve step rather than the pre-flight.
- **`describe('a checkout that cannot keep its order')`**: has an `afterEach` that calls `jest.restoreAllMocks()`. The visible comment says a refused reserve happens before the order is written, so there is no order to roll back.

## Relationships
- **Cart**: drives checkout through `cartService` (`addItemById`, `orderConfirm`, `getForBadge`) from `../../services`. It also imports `cartRepository` from `@modules/cart/repository` and uses it to set up carts (`setShippingMethod`).
- **Inventory**: `forceStockLevel` and `removeLevel` from `@modules/inventory/tests/factories` set stock levels directly. `inventoryService` is imported from `@modules/inventory`.
- **Orders**: `orderService`, plus `orderRepository`, `readOrder` and `countOrders` from `@modules/orders/tests/factories`. These cover order-side effects and the cancel/expiry paths.
- **Payments**: `paymentsModule` is registered so its subscriptions exist during checkout.
- **Kernel**: `resetDomainEvents` from `@kernel/events` clears subscriptions between tests. `outboxEventModel` and `settleOutboxNudges` from `@kernel/outbox` are used for outbox assertions.
- **Addresses**: `giveAddress` from `@modules/addresses/tests/factories` gives users an address.
- **Logger**: `logger` from `@infrastructure/adapters/logger` is imported, presumably to be spied on.

## Notes
- Several imports (`logger`, `inventoryService`, `orderService`, `removeLevel`, `outboxEventModel`, `settleOutboxNudges`, `asCustomer`, `callerContextAs`, `readOrder`, `countOrders`) aren't used in the visible part of the file. They are probably used in later sections.
- A cart reserves nothing. Stock is only held at `orderConfirm`, so tests lower stock with `forceStockLevel` after adding to the cart to create shortfalls.
- Concurrency tests assert on the sorted outcomes (`[false, true]`) instead of on which user wins.
- The error `details.lines` objects are compared with `toEqual`, so the shape is exactly four fields.
