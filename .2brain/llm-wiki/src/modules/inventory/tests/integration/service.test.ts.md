---
source: src/modules/inventory/tests/integration/service.test.ts
generated_at: 2026-12-15T06:15:39.633060+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/service.test.ts

## Purpose
Integration tests for the inventory module's service, run against a real Mongo database because every guarantee under test is a conditional write. The cross-module lifecycle (`src/modules/cart/tests/integration/stock.test.ts`) and the ledger replay invariant (`ledger.property.test.ts`) are covered elsewhere. This file covers the module's own edges: exactly-once claims, the two admin transitions and their refusals, and the sweep.

## Key elements
- **`jest.mock('@infrastructure/observability/audit', …)`**: replaces the audit port with `auditPortMock()` from `@tests/ports`. It is a replacement because `jest.spyOn` can't redefine the non-configurable getter on a CommonJS namespace import.
- **`setupTestDb()`** and an `afterEach(() => jest.restoreAllMocks())`.
- **`orphanedCount(stage)`**: reads `inventoryCommitOrphanedTotal` for the `'commit'` or `'ship'` stage label, returning 0 if there is no entry. Tests compare readings from before and after, since the registry outlives each test.
- **`overdueHolds()`**: reads the `inventory_overdue_holds` gauge from `metricsRegistry.getMetricsAsJSON()`. The gauge computes its value on `get`.
- **`anOrderId()`**: returns a unique, syntactically valid order id (the letter `b` plus a 23-digit hex counter).
- **`holdStatusOf(orderId)`**: returns the hold's status via `reservationRepository.findByOrderId`, or `undefined` if there is no hold.
- **`levelOf(productId)`**: returns `{onHand, reserved}` read through `stockLevelRepository`.
- **`withoutWindow(body)`**: runs `body` with `NODE_RESERVATION_TTL_MINUTES='0'`, so any hold it opens is already stale. It is scoped per call because a file-wide zero TTL would expire the holds other cases need.
- **`describe('reserveForOrder')`** (the only block visible in the excerpt) covers:
  - A hold is all-or-nothing: a shortfall returns `{held:false, shortfalls}` and leaves counters untouched.
  - The rollback is recorded in the ledger as `release` then `reserve` rows rather than netted away.
  - It is idempotent on the order id: a retry returns the same result and expiry, and reserves only once.
  - The expiry uses a caller-given window, else `NODE_RESERVATION_TTL_MINUTES`, else a 15-minute default.
  - A non-11000 database error from `reservationModel.create` propagates instead of being reported as a hold. This came from mutation testing.
  - When a later line throws, only what was actually taken is given back, and another order's hold is not touched.

## Relationships
- Drives `inventoryService` from `../../services` and reads state through `reservationRepository` and `stockLevelRepository` (`../../repository`). Imports `reservationModel` and `stockLevelModel` from `../../model`.
- Uses `createProduct`, `readProduct`, `deleteProduct` and `countersOf` from `products/tests/factories` to seed and inspect stock.
- Imports `inventoryAuditActions` (`../../audit`), `HOLD_ORPHANED` (`../../events`) and `outboxEventModel` (`@kernel/outbox`). They are imported alongside the audit port mock and the metrics imports, and the visible tests use none of them.
- Imports `inventoryCommitOrphanedTotal` (`services/orphan-counter`) and `metricsRegistry`, and imports `../../metrics` for its side effect of registering the metrics.
- Imports `withTransaction` (`@infrastructure/runtime/database`), `testCallerContext` (`@tests/callers`), `api` and `authenticateAs` (`@tests/http`), and `StockMovementReason` (`@types`).
- Imports `setupTestDb`, `setEnvironment`, `withEnvironmentOverrides` and `observePort` from the `@tests/*` support modules.

## Notes
- The metrics registry is process-wide, so assertions on counters use before/after deltas, not absolute values.
- Environment-dependent TTL cases use `withEnvironmentOverrides`. An `undefined` override exercises the shipped default.
- Some tests use `jest.spyOn` to inject failures (for example on `stockLevelRepository.applyDelta`, where the second call is made to reject). The call count is relative to when the spy is installed.
