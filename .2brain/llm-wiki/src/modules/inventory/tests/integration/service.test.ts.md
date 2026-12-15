---
source: src/modules/inventory/tests/integration/service.test.ts
generated_at: 2026-12-14T12:44:50.150625+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/service.test.ts

## Purpose
Integration tests for the inventory module's own service edges: the exactly-once claims on holds, the two admin transitions and their refusals, and the sweep. It runs against a real Mongo instance, since every guarantee under test is a conditional write. Cross-module lifecycle is covered elsewhere (`src/modules/cart/tests/integration/stock.test.ts`), and the replay invariant by `ledger.property.test.ts`.

## Key elements
- **`jest.mock('@infrastructure/observability/audit', ...)`**: replaces the audit port with `auditPortMock()` from `@tests/ports`. It is a replacement because `jest.spyOn` can't redefine the non-configurable getter on a CommonJS namespace import.
- **`setupTestDb()`** and an `afterEach(() => jest.restoreAllMocks())`.
- **`orphanedCount(stage)`**: reads `inventoryCommitOrphanedTotal` for a `'commit'` or `'ship'` label. Cases read it before and after, because the registry outlives a test.
- **`overdueHolds()`**: reads the `inventory_overdue_holds` gauge from `metricsRegistry`.
- **`anOrderId()`**: returns a unique, valid order id from a counter (the letter `b` plus 23 hex digits).
- **`holdStatusOf(orderId)`**: returns a hold's status through `reservationRepository`, or `undefined` if there is no hold.
- **`levelOf(productId)`**: returns `onHand` and `reserved` read through `stockLevelRepository`.
- **`withoutWindow(body)`**: runs `body` with `NODE_RESERVATION_TTL_MINUTES=0`, so any hold it opens is already stale. It is scoped per call because a file-wide zero TTL would expire the holds other cases need.
- **`describe('reserveForOrder')`** (the only suite visible here) covers:
  - All-or-nothing holds: a shortfall returns `{ held: false, shortfalls }` and leaves the counters untouched.
  - The rollback is recorded in the ledger as `release` then `reserve`, not netted to nothing.
  - Idempotency on order id: a retry returns the same result, including the same `expiresAt`, and reserves once.
  - Hold window: a caller-given window overrides the default, the `NODE_RESERVATION_TTL_MINUTES` env var is the fallback, and the default is 15 minutes when the variable is unset.
  - A non-duplicate DB error (not code 11000) from `reservationModel.create` propagates instead of reporting a hold. This test came from mutation testing.
  - If a later line throws, the service gives back only what it actually took and doesn't touch another order's hold. The test spies on `stockLevelRepository.applyDelta` and makes the second call reject.

## Relationships
- Drives `inventoryService` (imported from `src/modules/inventory/services/index.ts`) and reads state through `reservationRepository` and `stockLevelRepository` (`src/modules/inventory/repository.ts`). It also spies on `reservationModel.create`, with the model imported from `src/modules/inventory/model.ts`.
- Imports the audit actions (`src/modules/inventory/audit.ts`), `HOLD_ORPHANED` (`src/modules/inventory/events.ts`), `outboxEventModel` (`src/kernel/outbox.ts`), and `withTransaction` (`src/infrastructure/runtime/database.ts`). These are for the sweep and orphan cases, beyond the part of the file shown.
- Reads `inventoryCommitOrphanedTotal` from `src/modules/inventory/services/orphan-counter.ts`. It imports `src/modules/inventory/metrics.ts` for its side effect, registering the `inventory_overdue_holds` gauge in `metricsRegistry` (`src/infrastructure/observability/metrics-registry.ts`).
- The audit port (`src/infrastructure/observability/audit.ts`) is mocked, with the mock built in `@tests/ports`.
- Uses product fixtures from `src/modules/products/tests/factories.ts` (`createProduct`, `readProduct`, `deleteProduct`, `countersOf`).
- Uses `StockMovementReason` from `@types` (`src/types/index.ts`), plus test helpers from `@tests/environment`, `@tests/callers` (`tests/support/callers.ts`), `@tests/http` (`tests/support/api.ts`), and `@tests/setup-test-db`.

## Notes
- The metrics registry is process-wide, so counters and gauges are asserted as deltas, not absolute values.
- Environment overrides go through `withEnvironmentOverrides` and are per-case. The file never changes the TTL globally.
- Ledger ordering is asserted via `listMovements`, which returns newest first (`release` before `reserve`).
