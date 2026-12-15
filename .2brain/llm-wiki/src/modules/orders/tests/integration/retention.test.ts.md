---
source: src/modules/orders/tests/integration/retention.test.ts
generated_at: 2026-12-15T06:23:32.936368+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/retention.test.ts

## Purpose
Integration tests for order PII retention. Account erasure detaches an order from its user instead of deleting it. The `reap:orders` sweep (`orderService.anonymizeDueOrders`) then scrubs the remaining PII once the retention window has elapsed. The erasure cascade is tested through real module wiring (`personalData.erase` → `detachUserId`), not by calling the service function directly. A direct call would still pass if `src/modules/orders/module.ts` stopped declaring the hook.

## Key elements
- `redactedIds()`: reads the outbox for `order.redacted` rows and returns their sorted `aggregateId`s.
- `DAY`: one day in milliseconds, used to shift dates.
- `eraseAndSweep(build, overrides)`: creates a user, product and order, runs `build`, erases the user with `eraseAsScheduled`, runs `anonymizeDueOrders()`, and returns `{ scrubbed, order }` with the reloaded order.
- `describe('orders — detach on account erasure')`:
  - A hard delete unsets `userId` and sets `piiClockStartedAt`.
  - The order itself survives.
  - A soft delete (`userService.removeById(..., false, admin)`) leaves the order untouched.
  - Another account's orders are not touched.
- `describe('orders — the claim window decides when a paid order loses its buyer')` covers when an erased buyer's order gets scrubbed:
  - Never-paid orders, including canceled ones, are scrubbed on the first sweep.
  - A canceled order whose money arrived late is counted from the money-received date plus `NODE_ORDER_PII_DAYS_UNDELIVERED`.
  - A paid order is counted from `paidAt` even if late money also arrived.
  - A delivered order is held until `conformityUntil`, plus `NODE_ORDER_PII_DAYS_AFTER_GUARANTEE`.
  - A paid order canceled without delivery uses `paidAt` plus the undelivered days.
  - Orders still `paid`, `processing` or `shipped` at erasure (via `it.each`) are not scrubbed. Once delivered, they follow `conformityUntil`.
  - The scrub unsets the addresses.
  - `order.redacted` is emitted exactly once per scrub.
- `describe('orders — anonymizeDueOrders (reap-orders sweep)')`: checks that the sweep scrubs the email (the earlier tests expect `anonymized@deleted.invalid`) and unsets both addresses and the notes once the clock has started. The visible content stops partway through this block.

## Relationships
- **Orders module**: `orderRepository` (`repository.ts`) loads orders for assertions. `orderService` (`services/index.ts`) provides `anonymizeDueOrders`. `model.ts` is imported as `orderModel`.
- **Test factories**:
  - `orders/tests/factories` supplies `createOrder`, `toOrderItem`, and helpers that set state directly: `detachOrderUserId`, `forceOrderStatus`, `markOrderPaidAt`, `markOrderMoneyReceivedAt`, `setConformityUntil`.
  - `users/tests/factories` supplies `createUser` and `eraseAsScheduled`.
  - `products/tests/factories` supplies `createProduct`.
- **Users module**: `userService` (`@modules/users`) performs the soft delete.
- **Kernel**: `resetDomainEvents` (`events.ts`) runs in `afterEach`. `outboxEventModel` (`outbox.ts`) is queried for `order.redacted` rows.
- **Infrastructure**: `versionOf` is imported from `persistence/versioning`.
- **Test support** (`tests/support/*`): `callerContextAs` (`callers.ts`), `registerCheckoutModules` (`checkout-modules.ts`), `setEnvironment` (`environment.ts`), plus `setupTestDb` and `asSuccess`.
- **Types**: `OrderStatus` from `src/types/index.ts`.

## Notes
- Tests that use the cascade call `registerCheckoutModules()` in `beforeEach` and `resetDomainEvents()` in `afterEach`, so the real hooks are wired.
- Retention windows are tuned per test with `setEnvironment`. The variables are `NODE_ORDER_PII_DAYS_UNDELIVERED` and `NODE_ORDER_PII_DAYS_AFTER_GUARANTEE`.
- Tests use dates just either side of a threshold (for example 99 and 101 days), asserting that `anonymizeDueOrders` returns 0 and then 1.
