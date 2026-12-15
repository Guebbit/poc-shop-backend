---
source: src/modules/inventory/tests/integration/hold-crash-window.test.ts
source_sha256: 6a6e6074a4357a6382bd00f8f61d4847c153062d89ef349a9d2164aa11c20d67
context_sha256: 8b79cf3f626fe69c3c90521b4c469b51f4b47e197631a354b25f2bec5ba61f62
generated_at: 2026-12-14T12:43:28.237818+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/hold-crash-window.test.ts

## Purpose
Integration tests for the inventory hold lifecycle. They check that a failure partway through a hold operation leaves no half-finished state. The hold's status claim and the per-line counter moves happen in one transaction. If a write throws, the claim is undone too. A retry can then claim the hold again and finish, instead of finding it closed and reporting "already done" while the counters never moved. After the failed call and after the retry, the stock level must agree with the hold's status.

## Key elements
- `setupTestDb()` / `afterEach(jest.restoreAllMocks)`: sets up the test database and restores spies after each test.
- `ORDER`: a 24-character order id that is valid as an ObjectId.
- `failOnce(reason)`: spies on `stockLevelRepository.applyDelta` so the next call with that `StockMovementReason` rejects with `connection reset`. All other calls pass through to the real implementation.
- `levelOf(productId)`: returns `{ onHand, reserved }` for a product's stock level.
- `ledgerIdsOf(orderId)`: returns the ids of the `stockMovementModel` rows whose `reference` is the order, oldest first.
- `itemCount()`: returns how many lines the order's hold currently has.
- Test groups:
  - **Crash between claim and counter move**: `shipForOrder`, `releaseForOrder` and `releaseCommittedForOrder` each fail once. The `ship` test checks the hold is still `committed` after the failure. Each retry must end with the right counters (`onHand: 6` after a ship of 4 from 10, `onHand: 10` after a release, `reserved: 0` in all three).
  - **A line whose counters refuse**: the later line's `reserved` is zeroed, so `shipForOrder` rejects with `the counters refused`. The hold stays `held` and the earlier line's counters are rolled back.
  - **Checkout killed between two lines**: a gated `applyDelta` stalls the second line of `reserveForOrder`. Meanwhile the hold is expired and `runReservationSweep` runs. The sweep must free only the lines the hold actually took, and must not touch another order's reserved units. The stalled checkout then rejects and gives nothing back a second time. The ledger rows are the same as after the sweep.
  - **Rollback whose release throws**: a line with no level row makes `reserveForOrder` unwind. The unwind's release fails once. The result has `held: false` and the hold stays `held` with the units still reserved. After the hold is expired, the sweep frees them.

## Relationships
- Calls `inventoryService` from `../../services` (`reserveForOrder`, `commitForOrder`, `shipForOrder`, `releaseForOrder`, `releaseCommittedForOrder`, `runReservationSweep`).
- Uses `stockLevelRepository` (`applyDelta`, `findByProductId`) and `reservationRepository` (`findByOrderId`) from `../../repository`. `applyDelta` is the spy target.
- Uses `stockLevelModel`, `reservationModel` and `stockMovementModel` from `../../model` to set up inconsistent records, expire holds and read the ledger directly.
- `createProduct` from `@modules/products/tests/factories` seeds products with `onHand` stock.
- `StockMovementReason` from `@types` selects which `applyDelta` call to fail or gate.
- `setupTestDb` from `@tests/setup-test-db` provides the database.

## Notes
- The fault injection is a mock on `applyDelta`, so it only simulates a failed counter write. It does not kill a process.
- The "killed checkout" test releases its gate at the end of the sweep-and-check section so no transaction hangs past teardown.
- Product ids are sorted with `toSorted()`. The tests appear to rely on that order for which line is first and which is second.
