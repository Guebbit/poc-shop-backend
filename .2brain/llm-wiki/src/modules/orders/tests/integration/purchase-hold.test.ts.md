---
source: src/modules/orders/tests/integration/purchase-hold.test.ts
source_sha256: 810734f977f26b0ab6ea0ce6c0c949ff771104d0acd4f76bcc9dd60c0fca9770
context_sha256: eb5f7c5012b1ac66f2cf033ddc6e260486fc3fa391cea9e563fcddd044f33fd2
generated_at: 2026-12-14T13:32:18.090878+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/purchase-hold.test.ts

## Purpose
Integration tests for the orders module's "purchase hold". This is a pause on a buyer's checkout after repeated cancellations. It is driven by the `order.canceled` fact. The tests check that only the buyer's own cancels count, that the hold is placed once, that staff are told once, and that a staff lift restarts the count. The spec is in `docs/modules/orders.md#the-purchase-hold`.

## Key elements
- **Mocked mailer:** `@infrastructure/adapters/mailer` is replaced with a `jest.fn()` `enqueueEmail`. It resolves `undefined` because the buyer mail chains `.catch`. The tests assert on the queue, not the email copy.
- **`setupTestDb()` and hooks:** `beforeEach` resets the mock and clears `placedFacts`. It also subscribes to `ORDER_PURCHASE_HOLD_PLACED`. `afterEach` calls `resetDomainEvents()` and `jest.restoreAllMocks()`.
- **Order helpers:**
  - `cancelOneAsBuyer`: creates a pending order and cancels it as the customer through `orderService.cancelOnRequestById`.
  - `cancelOnePaidAsBuyer`: does the same with a paid order.
  - `withdrawOneUnpaid`: uses `orderService.withdrawById`.
  - `letOneExpire`: uses `orderService.expireReservationById`.
- **Assertion helpers:**
  - `flaggedAt(id)`: reads `purchaseHoldRepository.findByUserId(id)` and returns `flaggedAt`.
  - `buyerCanceled(orderId)`: builds the `{ orderId, refund: true, cause: 'customer' }` payload.
  - `placedFacts` / `staffNotices()`: the collected `order.purchase_hold_placed` events.
  - `holdOf(id)`: calls `orderService.purchaseHoldOf`.
- **`describe('considerPurchaseHold')`** covers these cases:
  - no hold after two cancels, and a hold after the third (reason `repeated_cancellations`, `until` in the future, one staff notice);
  - redelivery of the same cancel is idempotent;
  - only `cause: 'customer'` counts, so staff (`operator`) cancels are ignored;
  - `liftPurchaseHold` restarts the count;
  - the limit is configurable through the `NODE_PURCHASE_HOLD_CANCEL_COUNT` override;
  - the announced payload is `{ tenantId: DEPLOYMENT_TENANT_ID, userId, until }`;
  - the module wiring to `order.canceled`;
  - a repository failure is logged as `purchase hold check failed` and the call still resolves;
  - a missing order is a no-op.
- **`describe('the pause counts what bots do')`** covers the other ways an unpaid order ends:
  - the third expired reservation (`reservation_expired`, `refund: false`) triggers a hold;
  - the third unpaid withdrawal (`withdrawal`) triggers a hold;
  - the two routes are counted together.

## Relationships
- **`../../services` (`orderService`):** the system under test (`considerPurchaseHold`, `liftPurchaseHold`, `purchaseHoldOf`, plus the cancel, withdraw and expire entry points).
- **`../../repository`:** `purchaseHoldRepository` is read directly. `orderRepository` is imported from the same module and spied on to simulate a DB failure.
- **`../../events`:** `ORDER_CANCELED` and `ORDER_PURCHASE_HOLD_PLACED`.
- **`../../module`:** `ordersModule` is registered through `@kernel/registry` (`registerModules`) to test the real event wiring.
- **`@kernel/events`:** `emitDomainEvent`, `onDomainEvent`, `resetDomainEvents` and the `DomainEventMap` type.
- **`@kernel/outbox`:** `settleOutboxNudges` is awaited before emitting in the wiring test.
- **`@kernel/access/tenant`:** `DEPLOYMENT_TENANT_ID` is used in the expected notice.
- **`@infrastructure/adapters/mailer`:** mocked.
- **`@infrastructure/adapters/logger`:** the `logger` is spied on to check the logged failure.
- **Factories:** `createUser` (users), `createProduct` (products), and `createOrder` / `toOrderItem` (orders).
- **`@types`:** `OrderStatus`.
- **`@domain-primitives/time`:** `DAY_MS` is imported.
- **Test utilities:** `@tests/setup-test-db`, `@tests/callers` and `@tests/environment`.

## Notes
- Cases call `considerPurchaseHold` directly with synthetic payloads. Only the wiring test goes through `emitDomainEvent`.
- `placedFacts` is declared with `const` after the `beforeEach` that uses it. This works because the hook runs later.
- `cancelOnePaidAsBuyer` and `DAY_MS` appear in the visible part of the file, but their use is not shown there.
