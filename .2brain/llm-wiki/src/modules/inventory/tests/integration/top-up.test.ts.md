---
source: src/modules/inventory/tests/integration/top-up.test.ts
generated_at: 2026-12-14T12:45:06.383290+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/top-up.test.ts

## Purpose
Integration tests for topping up an order's stock hold after a parcel was lost. They cover three behaviors of `inventoryService.reserveMoreForOrder`. Free shelf units are reserved, and units held for another order are never taken. Units the shelf can't cover are claimed outside the backorder cap. A hold that already ended is reopened as `committed` and keeps its place in the paid queue. They also check that `releaseTopUpForOrder` ends the hold `shipped`, not `released`. The file's header links to `docs/modules/inventory-reservations.md#owed-after-a-loss`.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `anOrderId()`: returns a unique, valid-format order id (the letter `e` plus a 23-digit zero-padded hex counter).
- `productWith(shelf)`: creates a product with `shelf` units on hand. Backorder is closed, with the default cap of `0`. It returns the product id as a string.
- `shippedOrder(productId, quantity)`: reserves, commits and ships `quantity` units for a new order, and returns the order id.
- `levelOf`, `holdOf`, `itemsOf`, `statusOf`: read helpers.
  - `levelOf` returns `onHand`, `reserved`, `available` and `backordered`.
  - `holdOf` returns `status`, `committedAt` and the items as `{quantity, kind}`.
  - `itemsOf` and `statusOf` return just the items or just the status.
- `topUp(orderId, productId, quantity)`: runs `reserveMoreForOrder` inside `withTransaction`. It returns entries shaped `{productId, shelf, owed}`.
- `describe('reserveMoreForOrder')` cases:
  - It reserves free shelf units and owes nothing when the shelf covers the parcel.
  - It reopens a `shipped` hold as `committed`, keeping the original `committedAt`.
  - It claims units the shelf can't cover as `backorder` items outside the closed cap.
  - It writes those units to the ledger with reason `owed`, not `backorder`, and with a `backorderedDelta`.
  - It lets an owed claim past the closed cap, while a new `spill` sale of the same product is still refused.
  - It never takes units held for another order.
  - It grows an open hold instead of replacing it.
  - It claims nothing and doesn't fail when the product has no stock level.
- `describe('releaseTopUpForOrder')`: giving back both the shelf and backorder parts zeroes `reserved` and `backordered`, and the hold ends `shipped`.

## Relationships
- `../../services` (`inventoryService`): the unit under test. The file calls `reserveForOrder`, `commitForOrder`, `shipLinesForOrder`, `receive`, `reserveMoreForOrder` and `releaseTopUpForOrder`.
- `../../repository`: `reservationRepository`, `stockLevelRepository` and `stockMovementRepository` are used to assert on state and the ledger. The ledger search uses `UNSCOPED`, imported from `create-repository`.
- `@infrastructure/runtime/database`: supplies `withTransaction`, which passes sessions to the service calls.
- `@tests/setup-test-db` and `@tests/callers`: provide the DB setup and `testCallerContext`, which is passed to `receive`.
- `@modules/products/tests/factories` (`createProduct`) and `../factories` (`removeLevel`): fixture helpers. `removeLevel` deletes a product's stock level.

## Notes
- Order ids must be distinct because holds are keyed by order id. The counter is module-level and never reset.
- Some tests set up a partial shelf by shipping all units and then calling `receive` for a smaller amount.
- Ledger assertions separate the `owed` reason from the preorder `backorder` reason.
