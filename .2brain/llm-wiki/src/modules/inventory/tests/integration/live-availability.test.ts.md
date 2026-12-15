---
source: src/modules/inventory/tests/integration/live-availability.test.ts
source_sha256: 8289922bd1832d796d0ed11598f1333055fe3cad3b994d9bde899940b60f4075
context_sha256: 2331c6e283b14ab618f0fe238efc95d9f68d81514b5a153a9c607eb6c2d799b0
generated_at: 2026-12-14T12:44:00.629497+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/live-availability.test.ts

## Purpose
Integration tests for `inventoryService.liveAvailabilityOf`. This is the availability the cart clamps from. It reads the ledger directly on every call and never uses the 60-second cache. The tests guard against a clamp that works from a stale cached number and lets a cart write through on a sale the cache hasn't seen. They run against the real service, ledger and catalogue, with the real cache adapter. Without Redis that adapter answers every read with a miss, so only a live read can see a stock move.

## Key elements
A single `describe('liveAvailabilityOf')` block with six cases. The function returns a map keyed by product id string.
- **Shelf and number:** a product with `onHand: 4` returns `{ availability: 'in_stock', quantityAvailable: 4, shelf: 4 }`.
- **Stock move seen at once:** after `adjust(id, -3, 'stocktake', testCallerContext)`, the result is `quantityAvailable: 1, shelf: 1`.
- **Off-sale product (`purchasable: false`):** returns `out_of_stock` with `quantityAvailable: 0`, but `shelf` keeps the real on-hand value (9).
- **Backorder:**
  - An uncapped backorder (`backorderLimit: null`) omits `quantityAvailable` and returns `{ availability: 'in_stock', shelf: 2 }`.
  - A capped backorder (`onHand: 2`, `backorderLimit: 5`, `backordered: 1`) returns `quantityAvailable: 6`, `shelf: 2`.
- **Emptied level:** after `forceStockLevel(id, 0, 0)`, the result is `out_of_stock` with quantity 0 and shelf 0.
- **Unknown and duplicate ids:** `MISSING_ID` is left out of the map, and a repeated id appears once.

## Relationships
- `src/modules/inventory/services/index.ts`: supplies `inventoryService`, whose `liveAvailabilityOf` and `adjust` are the code under test.
- `src/modules/inventory/tests/factories.ts`: supplies `forceStockLevel`, used to set a stock level directly.
- `src/modules/products/tests/factories.ts`: supplies `createProduct`, which seeds products with `onHand`, `purchasable`, `allowBackorder`, `backorderLimit` and `backordered`.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module level to set up the test database.
- `tests/support/callers.ts`: supplies `testCallerContext`, passed to `adjust`.
- `tests/support/ids.ts`: supplies `MISSING_ID`, an id that matches no product.

## Notes
- A live result has no date. The first test title says "with no date", but the assertions only check `availability`, `quantityAvailable` and `shelf`.
- `quantityAvailable` is deliberately absent, not undefined or 0, for uncapped backorders. The test uses `toEqual` to pin that.
