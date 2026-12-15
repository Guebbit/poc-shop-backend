---
source: src/modules/orders/tests/integration/retention.test.ts
generated_at: 2026-12-14T13:33:27.406608+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/retention.test.ts

## Purpose
Integration tests for the orders module's PII retention flow. When an account is erased, the order is kept as the sale record but detached from the user, and a PII clock starts. The `reap:orders` sweep (`orderService.anonymizeDueOrders`) later scrubs the remaining personal data once the retention window has elapsed. The cascade is tested through real module wiring (`registerCheckoutModules`, `personalData.erase` → `detachUserId`). The module doc says a direct service call would still pass if `src/modules/orders/module.ts` stopped declaring the hook.

## Key elements
- `redactedIds()`: reads `order.redacted` rows from the outbox and returns their sorted `aggregateId`s.
- `DAY`: one day in milliseconds, used to shift dates in the tests.
- `eraseAndSweep(build, overrides)`: creates a user, product and order, runs `build`, erases the user, runs `anonymizeDueOrders()`, and returns `{ scrubbed, order }` with the order reloaded.
- `describe('orders — detach on account erasure')`:
  - A hard delete via `eraseAsScheduled` unsets `userId` and sets `piiClockStartedAt`.
  - The order itself survives.
  - A soft delete (`userService.removeById(..., false, ...)`) leaves the order untouched.
  - Another account's orders are not touched.
- `describe('orders — the claim window decides when a paid order loses its buyer')`:
  - A never-paid order, including a canceled one, is scrubbed on the first run. The email becomes `anonymized@deleted.invalid` and `piiClockStartedAt` is unset.
  - A canceled order whose money arrived late (set with `markOrderMoneyReceivedAt`) is counted from that date plus `NODE_ORDER_PII_DAYS_UNDELIVERED`.
  - A paid order is counted from `paidAt`, even if late money also landed.
  - A delivered order waits for `conformityUntil`, plus `NODE_ORDER_PII_DAYS_AFTER_GUARANTEE`.
  - An order canceled after payment uses `paidAt` plus the undelivered days.
  - Orders still `paid`, `processing` or `shipped` at erasure are not scrubbed. Once delivered, they follow `conformityUntil`.
  - The shipping address is unset along with its country.
  - `order.redacted` is announced exactly once per scrub.
- `describe('orders — anonymizeDueOrders (reap-orders sweep)')`: checks that the sweep scrubs the email, unsets both addresses and the notes once the clock has started. The visible content stops partway through this block.

## Relationships
- **Orders module** (`src/modules/orders/repository.ts`, `src/modules/orders/model.ts`, `src/modules/orders/services/index.ts`): the repository's `findById` checks the results, and the service's `anonymizeDueOrders` is the code under test. `orderModel` and `versionOf` (`src/infrastructure/persistence/versioning.ts`) are imported.
- **Factories** (`src/modules/orders/tests/factories.ts`, `src/modules/products/tests/factories.ts`, `src/modules/users/tests/factories.ts`): build users, products and orders. They also supply helpers that force state: `detachOrderUserId`, `forceOrderStatus`, `markOrderPaidAt`, `markOrderMoneyReceivedAt`, `setConformityUntil`. `eraseAsScheduled` triggers the real erasure cascade.
- **Users** (`src/modules/users/index.ts`, `src/modules/users/services/index.ts`): `userService` is used for the soft-delete case (`removeById`).
- **Kernel** (`src/kernel/events.ts`, `src/kernel/outbox.ts`): `resetDomainEvents` runs in `afterEach`, and `outboxEventModel` is queried for `order.redacted` rows.
- **Types** (`src/types/index.ts`): supplies `OrderStatus`.
- **Test support** (`tests/support/callers.ts`, `tests/support/checkout-modules.ts`, `tests/support/environment.ts`): `callerContextAs('admin')`, `registerCheckoutModules` and `setEnvironment`. `setupTestDb` and `asSuccess` are also imported from the test aliases.

## Notes
- `setupTestDb()` is called once at module level.
- The first two describe blocks register the checkout modules in `beforeEach`. The visible part of the third block has no such setup.
- Retention windows are driven by the env vars `NODE_ORDER_PII_DAYS_UNDELIVERED` and `NODE_ORDER_PII_DAYS_AFTER_GUARANTEE`, set per test with `setEnvironment`.
- Tests move time by rewriting order dates (`paidAt`, money-received date, `conformityUntil`) instead of faking the clock.
