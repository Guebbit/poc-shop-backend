---
source: src/modules/inventory/tests/integration/backorder-arrivals.test.ts
source_sha256: f5e5d7575d15e91807c464084cb894f9d623b5ea9b3bcbb540ba9d927d1d4a6c
context_sha256: 18b2014287b01616c7f294ed92701d5951288f28f623105c250661fdf49c0faa
generated_at: 2026-12-15T06:14:20.879295+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/backorder-arrivals.test.ts

## Purpose
Integration tests for the rule that every write that makes a unit sellable first serves paid buyers waiting on a backorder, in the write's own transaction. The module doc lists the triggers: a stocktake that finds units, a returned parcel, an expired or canceled hold, and a remainder cancel. A plain receipt is not the only trigger. It links to `docs/modules/inventory-reservations.md#preorders`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `anOrderId()`: returns a unique, valid order id. The id is the letter e followed by a zero-padded hex counter (`orderCounter`).
- `levelOf(productId)`: reads the stock level via `stockLevelRepository` and returns `{ onHand, reserved, available, backordered }`.
- `itemsOf(orderId)`: reads the hold via `reservationRepository.findByOrderId` and returns its items as `{ quantity, kind }`.
- `soldOutWithAPaidBuyerWaiting(shelf)`: fixture builder.
  - It creates a product with `shelf` units on hand and sets a backorder limit of 5.
  - A `holder` order reserves all shelf units, so none is sellable.
  - A `waiting` order reserves 1 unit with `kind: 'backorder'` and is then committed (paid).
  - It returns `{ productId, holder, waiting }`.
- `describe('a unit that becomes sellable')`: the test cases below. All except the last expect the waiting buyer's hold to become `[{ quantity: 1, kind: 'stock' }]`.
  - `adjust` (stocktake finding a unit).
  - `restockReturnedLines` (inside `withTransaction`).
  - `runReservationSweep` after the holder's `expiresAt` is backdated via `reservationModel.updateOne`. The other freed unit stays available (`available: 1`).
  - `releaseForOrder` (unpaid cancel).
  - `releaseCommittedForOrder` (paid cancel, after `commitForOrder`).
  - `releaseLinesForOrder` for part of a committed shipment. The holder keeps its other unit, so `reserved` is 2.
  - A negative case: releasing a backorder-kind claim only frees allowance. It serves nobody, so `available` and `backordered` are both 0.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb`.
- `@tests/callers` (`tests/support/callers.ts`): provides `testCallerContext`, passed to `adjust`.
- `@modules/products/tests/factories` (`src/modules/products/tests/factories.ts`): `createProduct` seeds products with `onHand`.
- `@infrastructure/runtime/database` (`src/infrastructure/runtime/database.ts`): `withTransaction` supplies the session that the restock and release calls take.
- `../../services` (`src/modules/inventory/services/index.ts`): `inventoryService` is the system under test.
- `../../model` (`src/modules/inventory/model.ts`): `reservationModel` is used to backdate hold expiry.
- `../../repository` (`src/modules/inventory/repository.ts`): `reservationRepository` and `stockLevelRepository` are used for assertions only.
- `src/modules/delivery/tests/unit/fulfillment.test.ts`: a neighbor in the graph, but this file shows no direct interaction with it.

## Notes
- `anOrderId`'s counter keeps ids unique within the file. Holds are keyed by order id.
- Several tests assert `reserved` and `available` through `toMatchObject`, so only the listed counters are checked. The `adjust` test uses `toEqual` on all four.
- The sweep test sets `expiresAt` to `new Date(0)` directly on the model rather than waiting for real expiry.
