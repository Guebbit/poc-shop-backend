---
source: src/modules/inventory/tests/integration/multi-line-race.test.ts
source_sha256: 8325fdb5bcfc49915ceb69a1f2bb2da41bdcbd9d3e05e0c5fa95e15449bd943d
context_sha256: ae85f909f92a9c11a228d45b34f5e3764a8e9f84acf5519f75c3d39f2db3dd5f
generated_at: 2026-12-19T11:32:14.767752+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/multi-line-race.test.ts

## Purpose
Integration test for hold reservation in the inventory module. It races two multi-line holds on the same two products, listed in opposite order. It checks that exactly one hold stands, so the system never refuses both orders when the stock covers one. The reservation logic takes its lines in a canonical order (sorted by product id), and that ordering is what prevents the both-refused outcome. The test forces the interleaving with a barrier, so it runs the same way every time.

## Key elements
- `holdLaterReservesUntilFirstWritesLand(firstWrites)`: a helper that spies on the repository's `applyDelta` with `jest.spyOn`.
  - Non-`reserve` writes pass straight through to the real implementation.
  - `reserve` writes beyond the first `firstWrites` wait on a promise.
  - The promise resolves once all the first writes have settled. A write counts as settled whether it resolves or rejects, because a transaction write conflict can reject and retry.
- `afterEach(jest.restoreAllMocks)`: removes the spy after each test.
- The single test creates two products with `onHand: 5`.
  - It runs two `reserveForOrder` calls concurrently, each holding 3 units of both products. One lists left then right, the other right then left.
  - It asserts that exactly one outcome has `held`.
  - It asserts that `reservationModel` has `standing` documents with status `held`, and the remaining ones with status `released`.
  - For each product, it asserts that `level.reserved` equals `standing * 3` and `level.available` equals `5 - standing * 3`.

## Relationships
- `tests/support/setup-test-db.ts`: `setupTestDb()` sets up the database for the suite.
- `src/modules/products/tests/factories.ts`: `createProduct` creates the products.
- `src/modules/inventory/services/index.ts`: exports `inventoryService`, whose `reserveForOrder` is the code under test.
- `src/modules/inventory/repository.ts`: exports `stockLevelRepository`. The test spies on its `applyDelta` to build the barrier and reads final levels with `findByProductId`.
- `src/modules/inventory/model.ts`: `reservationModel` is queried to count held and released reservations.
- `src/types/index.ts`: provides `StockMovementReason`, whose `reserve` value the spy uses to pick out reserve writes.

## Notes
- The spy replaces an own method of a plain object. The source comment says this keeps `jest.spyOn` safe under the swc mutation harness.
- The barrier is called with `firstWrites = 2`, one first write per order. The later write of each order waits until both first writes have landed. Without the canonical ordering, each order would take its first line, find the other's unit gone, and release its own, so both would be refused.
- A refused hold is expected to remain as a `released` record and never be deleted.
