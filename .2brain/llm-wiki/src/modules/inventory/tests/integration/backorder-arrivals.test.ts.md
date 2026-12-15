---
source: src/modules/inventory/tests/integration/backorder-arrivals.test.ts
generated_at: 2026-12-14T12:42:28.531773+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/backorder-arrivals.test.ts

## Purpose
Integration test suite verifying that whenever a unit becomes sellable, it is first allocated to a paid buyer waiting on a backorder, within its own transaction. This applies to every write that frees or adds stock (stocktake, returned parcel, expired or canceled hold, remainder cancel), not only receipts. The module doc links to `docs/modules/inventory-reservations.md#preorders`.

## Key elements
- `setupTestDb()` is called at module level to prepare the test database.
- `anOrderId()` returns a unique, valid-format order id: a leading `e` letter plus a 23-digit zero-padded hex counter.
- `levelOf(productId)` reads the stock level and returns `{ onHand, reserved, available, backordered }`.
- `itemsOf(orderId)` returns the hold's items as `{ quantity, kind }` pairs.
- `soldOutWithAPaidBuyerWaiting(shelf)` is the fixture builder:
  - It creates a product with `shelf` units on hand and sets a backorder limit of 5.
  - It reserves all shelf units under a `holder` order, so nothing is sellable.
  - It reserves one `backorder` unit for a `waiting` order and commits it.
  - It returns `{ productId, holder, waiting }`.
- The `describe('a unit that becomes sellable')` block has seven cases. Six trigger a unit becoming sellable and expect the waiting order's hold to become `[{ quantity: 1, kind: 'stock' }]`:
  - `adjust` (stocktake)
  - `restockReturnedLines`
  - `runReservationSweep` after the holder's `expiresAt` is set to epoch
  - `releaseForOrder` (unpaid cancel)
  - `releaseCommittedForOrder` (paid cancel)
  - `releaseLinesForOrder` (partial shipment cancel)
- The seventh case is negative. Releasing the waiting buyer's own `backorder` claim via `releaseLinesForOrder` frees allowance, not shelf units, so no one is served. It expects `available: 0, backordered: 0`.

## Relationships
- `inventoryService` (`src/modules/inventory/services/index.ts`) is the system under test: `setBackorderLimit`, `reserveForOrder`, `commitForOrder`, `adjust`, `restockReturnedLines`, `runReservationSweep`, `releaseForOrder`, `releaseCommittedForOrder` and `releaseLinesForOrder`.
- `reservationModel` (`src/modules/inventory/model.ts`) is used directly to backdate a hold's `expiresAt`.
- `reservationRepository` and `stockLevelRepository` (`src/modules/inventory/repository.ts`) are used to read back holds and counters.
- `withTransaction` (`src/infrastructure/runtime/database.ts`) supplies the session for the service methods that take one.
- `createProduct` (`src/modules/products/tests/factories.ts`) creates the products.
- `setupTestDb` (`tests/support/setup-test-db.ts`) and `testCallerContext` (`tests/support/callers.ts`) provide DB setup and the caller context passed to `adjust`.
- `src/modules/delivery/tests/unit/fulfillment.test.ts` is a graph neighbor. This file doesn't import it.

## Notes
- Order ids must be unique within the file because holds are keyed by order id. The shared counter guarantees that.
- The expiry test passes `shelf = 2` and expects `available: 1` afterward. Two units come back, one goes to the queue, and the other is for sale.
- Several assertions use `toMatchObject` and check only the counters that matter in that scenario. The stocktake test asserts the full counter set.
