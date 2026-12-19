---
source: src/modules/inventory/tests/integration/service.test.ts
generated_at: 2026-12-19T11:32:51.769351+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/service.test.ts

## Purpose
Integration tests for the inventory service's own edges, run against a real Mongo because every guarantee is a conditional write. The cross-module lifecycle is covered by `src/modules/cart/tests/integration/stock.test.ts` and the replay invariant by `ledger.property.test.ts`. This file covers the exactly-once claims, the two admin transitions and their refusals, and the sweep.

## Key elements
- **`reserveForOrder` suite**: tests the all-or-nothing hold across lines, with shortfalls reported per product.
  - The rollback is recorded in the ledger as `release` then `reserve`, not netted to nothing.
  - Retries on the same order id are idempotent. The retry returns the first call's `expiresAt`, and counters move once.
  - Expiry comes from a caller-given window, else `NODE_RESERVATION_TTL_MINUTES` (45 in the test), else a 15-minute default.
  - A non-duplicate DB error from `reservationModel.create` (code 121) must propagate rather than report a hold. This case came from mutation testing.
  - If a later line throws, only what was taken is given back, and another order's hold is untouched. The test spies on `stockLevelRepository.applyDelta` and fails the second call.
- **`orphanedCount(stage)`**: reads `inventoryCommitOrphanedTotal` for the `commit` or `ship` stage. Tests compare before and after because the registry is process-wide.
- **`overdueHolds()`**: reads the `inventory_overdue_holds` gauge from `metricsRegistry`, which computes it on `get`.
- **`anOrderId()`**: returns a unique, valid 24-hex-character id from a counter, with a fixed-width zero-padded suffix.
- **`holdStatusOf(orderId)`**: returns the hold's status via `reservationRepository`, or `undefined` if there is no hold.
- **`levelOf(productId)`**: returns `onHand` and `reserved` read directly from `stockLevelRepository`.
- **`withoutWindow(body)`**: runs `body` with `NODE_RESERVATION_TTL_MINUTES=0`, so any hold it opens is already stale.
- **Setup**: `setupTestDb()` runs once, and `afterEach` calls `jest.restoreAllMocks()`.
- The audit port is replaced with `jest.mock`, using `auditPortMock()` from `@tests/ports`.

## Relationships
- Calls `inventoryService` from `src/modules/inventory/services/index.ts` (`reserveForOrder`, `listMovements`).
- Reads state through `reservationRepository` and `stockLevelRepository` in `src/modules/inventory/repository.ts`, and uses `reservationModel` and `stockLevelModel` from `src/modules/inventory/model.ts`. It spies on `reservationModel.create` and `stockLevelRepository.applyDelta`.
- Imports `inventoryAuditActions` (`src/modules/inventory/audit.ts`) and `HOLD_ORPHANED` (`src/modules/inventory/events.ts`). `outboxEventModel` from `src/kernel/outbox.ts` is imported for assertions on emitted events.
- Reads `inventoryCommitOrphanedTotal` from `src/modules/inventory/services/orphan-counter.ts` and `metricsRegistry` from `src/infrastructure/observability/metrics-registry.ts`. It imports `src/modules/inventory/metrics.ts` for its side effects, which register the metrics.
- Mocks the audit port, `src/infrastructure/observability/audit.ts`. It also imports `withTransaction` from `src/infrastructure/runtime/database.ts`.
- Uses product fixtures from `src/modules/products/tests/factories.ts` (`createProduct`, `readProduct`, `deleteProduct`, `countersOf`).
- Uses `StockMovementReason` from `src/types/index.ts`, and `testCallerContext`, `api` and `authenticateAs` from the test support helpers (`tests/support/callers.ts`, `tests/support/api.ts`).

## Notes
- The audit port is replaced, not spied on. `jest.spyOn` can't redefine the non-configurable getter that a CommonJS namespace import exposes. See `tests/support/ports.ts`.
- `withoutWindow` is defined at module scope. Setting the TTL to zero for the whole file would expire the holds that other cases depend on.
- Expiry assertions allow a tolerance of ±5 seconds.
