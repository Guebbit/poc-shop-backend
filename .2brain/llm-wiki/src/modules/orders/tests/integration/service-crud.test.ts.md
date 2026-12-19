---
source: src/modules/orders/tests/integration/service-crud.test.ts
source_sha256: 24a60a65018596dd623c792818bc9f7bd4b572ee8631550489e7997bce4fd81f
context_sha256: 7bb979e9e7100f9d517adfbbaeaf9d330864de25a3290f8ce555edadcb5fe3d0
generated_at: 2026-12-19T11:49:12.870449+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/service-crud.test.ts

## Purpose
Integration tests for the write half of the orders service (`getById`, `create`, `update`, `updateById`, `remove`, `removeById`), run against a real test DB. The read/aggregation half (`search`) is covered in a separate `service-search.test.ts`. The header calls out two behaviours that carry the most weight: `create` stores a product snapshot rather than a reference, so later repricing cannot change what a customer was charged. `getById`'s `scope` argument is an authorization boundary, and a mismatched scope must return `undefined`.

## Key elements
- **Setup:** `setupTestDb()` is called at module level, and `beforeEach(seedStartingRates)` seeds tax rates. `@infrastructure/adapters/mailer` is mocked so `enqueueEmail` is a `jest.fn()`, which lets tests assert on the queue instead of a sent email. `afterEach` runs `jest.restoreAllMocks()` and `jest.useRealTimers()`, so a failing test cannot leak a frozen clock.
- **`refusedLines(caller)`:** Tries to order 5 units of a product with `onHand: 1` and returns `details.lines` from the resulting 409 error.
- **`seedOrder()`:** Creates a user, a Keyboard (25.00) and a Mouse (10.00), and places an order as admin. It returns `{ user, keyboard, mouse, order }`.
- **`seedCanceledOrder()`:** Builds on `seedOrder()` and forces the order to `canceled` through `forceOrderStatus`. It reads the order back the way `removeById` does.
- **`createWithLines(quantities)`:** Creates one order with one fresh product per quantity (`onHand: 100`). It uses a random-UUID email on each call, because emails are unique and a test may place two orders.
- **`describe('create')`** (the visible cases) covers:
  - 201 on success.
  - Walk-in orders with no `userId`: the order has no account and `piiClockStartedAt` is set. For an order tied to an account, `piiClockStartedAt` stays unset.
  - An admin raising orders for a customer, a peer admin, and themselves.
  - Staff selling hidden (`active: false`) or off-sale (`purchasable: false`) products by hand, with stock reserved.
  - A soft-deleted product is refused with 409 `ORDER_PRODUCT_UNAVAILABLE`. Nothing is written and no hold is taken on the other lines.
  - A soft-deleted buyer, or one in the owner's deletion grace period, is refused with 409 `ORDER_BUYER_UNAVAILABLE`.
  - A caller without `display:Product` (a customer) gets 404 for hidden or soft-deleted products, and off-sale products are still sellable to them.

## Relationships
- Calls the service through `orderService`, imported from `@modules/orders/services`. It also imports `update` from `src/modules/orders/services/crud.ts` and `remove` from `src/modules/orders/services/remove.ts` directly.
- Reads persisted state through `orderRepository` (`src/modules/orders/repository.ts`), for example to check `userId`, `email` and `piiClockStartedAt`.
- Uses the factories in `src/modules/orders/tests/factories.ts` (`countOrders`, `createOrder`, `forceOrderStatus`, `toOrderItem`), `src/modules/products/tests/factories.ts` (`createProduct`, `saveProduct`, `countersOf`), `src/modules/users/tests/factories.ts` (`createUser`) and `src/modules/tax-rules/tests/factories.ts` (`seedStartingRates`).
- Imports `userService` from `@modules/users` (`src/modules/users/index.ts`).
- Uses support helpers from `tests/support/callers.ts` (`asCustomer`, `asAdmin`, `callerAs`, `callerContextAs`, `testCallerContext`) and `tests/support/clock.ts` (`freezeDate`). It also uses `@tests/response` (`asSuccess`, `asReject`), `@tests/ids` (`MISSING_ID`), `@tests/environment` and `@tests/setup-test-db`.
- Uses `OrderStatus` and `CallerContext` from `@types` (`src/types/index.ts`).

## Notes
- Tests check stock holds through `countersOf(...)` (`reserved` counts), and a refused order must leave `reserved` at 0.
- Tests use `asSuccess`/`asReject` to unwrap the service's response envelope.
