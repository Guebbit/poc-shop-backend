---
source: src/modules/orders/tests/integration/retention.test.ts
generated_at: 2026-12-19T11:48:49.333460+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/retention.test.ts

## Purpose
Integration tests for order PII retention. Account erasure detaches an order from its user instead of deleting it. The `reap:orders` sweep (`orderService.anonymizeDueOrders`) later scrubs the remaining PII once the retention window has elapsed. The erasure cascade (`personalData.erase` → `detachUserId`) is tested through real module wiring, not by calling the service function directly. A direct call would still pass if `src/modules/orders/module.ts` stopped declaring the hook.

## Key elements
- `redactedIds()`: returns the sorted aggregate ids of all `order.redacted` rows in the outbox.
- `DAY`: one day in milliseconds, used to place timestamps before or after window boundaries.
- `eraseAndSweep(build, overrides)`: creates a user, product and order, runs `build` on the order, erases the user, runs `anonymizeDueOrders()`, and returns `{ scrubbed, order }`.
- `describe('orders — detach on account erasure')`:
  - A hard-delete (`eraseAsScheduled`) unsets `userId` and sets `piiClockStartedAt`.
  - The order itself survives.
  - A soft delete via `userService.removeById(..., false, ...)` leaves the order untouched.
  - Another account's orders are not touched.
- `describe('orders — the claim window decides when a paid order loses its buyer')` covers these cases:
  - A never-paid order is scrubbed on the first sweep, even if canceled. Its email becomes `anonymized@deleted.invalid` and `piiClockStartedAt` is cleared.
  - A canceled order whose money arrived late (set with `markOrderMoneyReceivedAt`) is counted from that date plus `NODE_ORDER_PII_DAYS_UNDELIVERED`.
  - When `paidAt` is set, it takes precedence over late money.
  - A delivered order is held until `conformityUntil`. `NODE_ORDER_PII_DAYS_AFTER_GUARANTEE` extends that date.
  - A paid order canceled without delivery uses `paidAt` plus the undelivered days.
  - An `it.each` over `paid`, `processing` and `shipped` checks that these orders are not scrubbed at erasure. Once delivered, they follow `conformityUntil`.
  - Addresses are unset.
  - `order.redacted` is emitted exactly once per scrub.
- `describe('orders — anonymizeDueOrders (reap-orders sweep)')`: direct sweep tests. Each scrubs the email and unsets the addresses and notes once the clock has started. The visible part of the file ends partway through the first of these tests.

## Relationships
- **Order test helpers**:
  - `src/modules/orders/tests/factories.ts` supplies `createOrder`, `toOrderItem`, `detachOrderUserId`, `forceOrderStatus`, `markOrderPaidAt`, `markOrderMoneyReceivedAt` and `setConformityUntil`. These set up order state and time.
  - `src/modules/orders/repository.ts` is used to reload orders for assertions.
  - `src/modules/orders/model.ts` is imported.
  - `src/infrastructure/persistence/versioning.ts` supplies `versionOf`, which is imported.
- **Service under test**: `src/modules/orders/services/index.ts` supplies `orderService`, whose `anonymizeDueOrders` is the sweep.
- **Users**:
  - `src/modules/users/tests/factories.ts` supplies `createUser` and `eraseAsScheduled`, which drives the erasure cascade.
  - `src/modules/users/index.ts` supplies `userService`, used for the soft-delete case.
  - `src/modules/users/services/index.ts` is a neighbor but is not visibly used in the shown portion.
- **Fixtures**:
  - `src/modules/products/tests/factories.ts` supplies `createProduct`.
  - `src/modules/tax-rules/tests/factories.ts` supplies `seedStartingRates`, run in a top-level `beforeEach`.
- **Kernel**:
  - `src/kernel/events.ts` supplies `resetDomainEvents`, called in `afterEach`.
  - `src/kernel/outbox.ts` supplies `outboxEventModel`, queried for `order.redacted` rows.
- **Test support**: `tests/support/checkout-modules.ts` supplies `registerCheckoutModules`, which wires real modules for the cascade. `tests/support/callers.ts` supplies `callerContextAs('admin')`. `setupTestDb`, `setEnvironment` and `asSuccess` also come from `@tests/*` helpers.
- **Types**: `OrderStatus` comes from `src/types/index.ts`.

## Notes
- `setEnvironment` overrides `NODE_ORDER_PII_DAYS_UNDELIVERED` and `NODE_ORDER_PII_DAYS_AFTER_GUARANTEE` per test.
- Window tests check the boundary from both sides. The sweep returns 0 just inside the window and 1 just past it.
- The third `describe` block has no `registerCheckoutModules` or `resetDomainEvents` hooks in the visible portion.
- Some imports are not used in the visible portion: `detachOrderUserId`, `orderModel`, `versionOf`, `asSuccess`.
