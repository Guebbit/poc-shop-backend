---
source: src/modules/inventory/tests/integration/ledger.property.test.ts
source_sha256: 6e350de6e1affee4295453a5a798ab4733e999761369e3c6c5a8ec98d3cff6bd
context_sha256: 827ef8bcc470268ec637b0992677354721ba0c8bcfa6fa3130039afc12b0551c
generated_at: 2026-12-14T12:43:44.166501+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/ledger.property.test.ts

## Purpose
A property-based integration test (fast-check) asserting that replaying a product's stock-movement ledger reproduces its stored `onHand` and `reserved` counters for any generated sequence of inventory operations. It runs against a real Mongo database rather than mocks, with a fixed seed for reproducibility.

## Key elements
- `RUN`: shared fast-check config with a fixed seed (`20_260_817`), `numRuns` from `PROPERTY_RUNS_WITH_DATABASE` (env `TEST_PROPERTY_RUNS_DB`), and `endOnFailure: true`.
- `OPENING_ON_HAND` (500): the starting stock for every case, large enough that sequences don't get refused wholesale.
- `Step` / `step()`: the caller-level operation vocabulary and its arbitrary: `receive`, `adjust` (non-zero delta, -40..40), `reserve`, `commit`, `ship`, `release`, `expire`.
- `play(productId, steps)`: runs a sequence through `inventoryService`. It tracks at most one open hold, with a deterministic order id (`a` plus a hex counter padded to 24 chars), and whether that hold is paid. It skips steps that don't apply to the current hold state.
  - `release` calls `releaseCommittedForOrder` if the hold is paid, otherwise `releaseForOrder`.
  - `expire` calls `releaseForOrder` with `StockMovementReason.expire`, and only on unpaid holds.
- `replay(productId)`: sums `onHandDelta` and `reservedDelta` over all `stockMovementModel` rows for the product, and counts the rows.
- Tests:
  - Stored `onHand` equals `OPENING_ON_HAND` plus the summed `onHandDelta`, and stored `reserved` equals the summed `reservedDelta`.
  - Neither counter goes negative, and `reserved <= onHand`.
  - A refused reservation (quantity 99 against 2 on hand) returns `held === false` and writes no ledger rows. This is checked through both `replay` and `stockMovementRepository.search(..., UNSCOPED)`.

## Relationships
- `src/modules/inventory/model.ts`: `stockMovementModel` is queried directly to read ledger rows.
- `src/modules/inventory/repository.ts`: `stockMovementRepository` is used in the refused-transition test, where its `search` call is checked to return no items.
- `src/modules/inventory/services/index.ts`: supplies `inventoryService` (`receive`, `adjust`, `reserveForOrder`, `commitForOrder`, `shipForOrder`, `releaseForOrder`, `releaseCommittedForOrder`), which is the only way the test mutates state.
- `src/infrastructure/persistence/create-repository.ts`: provides the `UNSCOPED` scope passed to that search.
- `src/modules/products/tests/factories.ts`: `createProduct` seeds products and `countersOf` reads stored counters.
- `src/types/index.ts`: provides `StockMovementReason`.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module level to set up the test database.
- `tests/support/knobs.ts`: supplies `PROPERTY_RUNS_WITH_DATABASE`.
- `tests/support/callers.ts`: supplies `testCallerContext`, passed to `receive` and `adjust`.

## Notes
- The opening count is treated as the ledger's starting balance, so the ledger only explains changes since creation.
- `play` drives the public service API, not the internal transition chokepoint, so the refusals it hits are realistic.
- Order ids are derived rather than random so failing runs replay identically.
- If a generated sequence were refused end to end, the property would hold trivially, which is why the opening stock is large.
