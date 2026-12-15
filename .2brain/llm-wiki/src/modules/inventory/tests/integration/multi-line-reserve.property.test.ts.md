---
source: src/modules/inventory/tests/integration/multi-line-reserve.property.test.ts
source_sha256: da8c5a368d99b9c6525a9abb61015ca5536d42107682a39399495f14ba8e3f0c
context_sha256: a82aecbf6b43234e385863fca2d411a570312b66dc52fbcf1ec4f0f1ccd89a03
generated_at: 2026-12-14T12:44:10.582366+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/multi-line-reserve.property.test.ts

## Purpose
A property-based integration test (fast-check, real seeded Mongo) that checks the inventory stock level stays consistent with open reservations across arbitrary sequences of multi-line holds, shipments, releases and expiries. It states two invariants over generated sequences instead of hand-picked examples:
- `reserved` for a product equals the sum of that product's lines over all open reservations.
- `available == onHand - reserved`, and `onHand` has dropped by exactly the units shipped.

It also checks that a refused multi-line hold leaves nothing behind, which keeps the first invariant true after a rollback.

## Key elements
- `RUN`: fast-check config with a fixed seed (`20_261_004`), `numRuns` from `PROPERTY_RUNS_WITH_DATABASE`, and `endOnFailure: true`.
- `OPENING_ON_HAND` (8) and `PRODUCT_COUNT` (3): each product starts with 8 units, which is scarce enough that generated holds contend and some are refused.
- `Line` / `Step`: a step is either `place` (a list of lines) or `resolve` (pick an open hold and `ship`, `release` or `expire` it).
- `placeStep()`: generates 1–3 lines on distinct products, each with a quantity of 1–6.
- `resolveStep()`: generates a `resolve` step. `which` is an index taken modulo the number of open holds.
- `Outcome` / `addTo()`: per-product totals of units still claimed and units shipped.
- `play(productIds, steps)`: runs the steps against `inventoryService`.
  - `place` calls `reserveForOrder` with a deterministic, unique 24-character ObjectId-shaped order id. It tracks the order as open if `outcome.held` is true.
  - `ship` calls `commitForOrder` and then `shipForOrder`.
  - `release` and `expire` call `releaseForOrder` with `StockMovementReason.release` or `StockMovementReason.expire`.
  - Afterwards it computes the expected totals from the `reservationModel` documents. These count `held` and `committed` reservations as claimed and `shipped` ones as shipped. It does not use the counters under test.
- Test 1: runs 1–20 generated steps on 3 fresh products. It asserts `reserved`, `onHand` and `available` against the totals from `play`, and that held units never exceed what is left on hand.
- Test 2: reserves an order where the last line asks for `OPENING_ON_HAND + 1`. It asserts `held` is `false`, no `held` reservations exist, and every product's stock level is unchanged (`onHand` 8, `reserved` 0, `available` 8).

## Relationships
- `src/modules/inventory/services/index.ts`: supplies `inventoryService` (`reserveForOrder`, `commitForOrder`, `shipForOrder`, `releaseForOrder`), the code under test.
- `src/modules/inventory/model.ts`: supplies `reservationModel` and `stockLevelModel`, which are read directly and cleared with `deleteMany` to verify state.
- `src/modules/products/tests/factories.ts`: `createProduct` seeds products with a given `onHand` and `reserved`.
- `src/types/index.ts`: supplies `StockMovementReason` (`release`, `expire`).
- `tests/support/setup-test-db.ts`: `setupTestDb()` provides the real Mongo test database.
- `tests/support/knobs.ts`: `PROPERTY_RUNS_WITH_DATABASE` sets the number of runs (env `TEST_PROPERTY_RUNS_DB`).
- `src/modules/delivery/tests/unit/fulfillment.test.ts`: a graph neighbor. This file has no visible direct interaction with it.

## Notes
- The expected values come from the reservation documents, not from the stock counters, so the test is not circular.
- Order ids are derived from a counter, so failing runs replay deterministically (together with the fixed seed).
- `reservationModel.deleteMany({})` runs at the start of each property iteration, but the stock levels come from freshly created products.
- The header says this follows the same pattern as `ledger.property.test.ts`.
