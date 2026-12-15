---
source: src/modules/inventory/tests/integration/backorder-spill.test.ts
generated_at: 2026-12-14T12:42:42.551734+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/backorder-spill.test.ts

## Purpose
Integration tests for reserving an order line that may "spill" past on-hand stock. The shelf portion is reserved as stock, the remainder is claimed against the product's backorder cap, and the resulting hold records which units are which kind. The tests check that this happens atomically. See `docs/modules/inventory-reservations.md#preorders`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `anOrderId()`: returns a unique, valid-looking order id (the letter `f` plus a zero-padded 23-digit hex counter).
- `productWith(shelf, limit)`: creates a product with `onHand: shelf` and `allowBackorder: true`, then sets its backorder limit (`null` means no cap) via `inventoryService.setBackorderLimit`. Returns the product id.
- `spilling(productId, quantity)`: builds an order line with `spill: true`.
- `levelOf(productId)`: reads the stock level and returns `{ reserved, available, backordered }`.
- `itemsOf(orderId)`: reads the hold and returns its items as `{ quantity, kind }`.
- `describe('reserving a line that may spill')` covers these cases via `inventoryService.reserveForOrder`:
  - The line fits on the shelf, so it is all `stock` and nothing is owed.
  - The shelf covers part of the line, so it is split into a `stock` item and a `backorder` item, and `owed` lists the remainder.
  - The shelf is empty, so the whole line is a `backorder` item.
  - The shelf and cap together can't cover the line. The result is `held: false` with `shortfalls` (`requested`, `quantityAvailable`), nothing is taken, and the hold's status is `released`.
  - A later line refused by its cap rolls back an earlier line in the same order.
  - Two concurrent reservations race for the last unit. Both are held, and exactly one unit is owed in total.
  - A failure injected into the hold's item push (mocked once to reject) rethrows the error and leaves stock untouched, with the hold `released`.

## Relationships
- `inventoryService` (`src/modules/inventory/services/index.ts`): the code under test (`reserveForOrder`, `setBackorderLimit`).
- `reservationRepository` and `stockLevelRepository` (`src/modules/inventory/repository.ts`): used to inspect resulting state. The test also spies on one of `reservationRepository`'s methods to inject a failure.
- `createProduct` (`src/modules/products/tests/factories.ts`): creates the product fixtures.
- `setupTestDb` (`tests/support/setup-test-db.ts`): provides the database lifecycle.
- `src/modules/delivery/tests/unit/fulfillment.test.ts` is a graph neighbor, but this file has no visible import of it.

## Notes
- Order ids must be unique per test, because holds are keyed by order id. The shared module-level counter ensures that.
- After a refused or failed reservation, the hold still exists with status `released`. The tests assert this rather than the absence of a hold.
- The failure-injection spy is restored with `mockRestore()` after the rejection assertion. If the assertion throws first, the restore is skipped.
