---
source: src/modules/inventory/tests/integration/top-up.test.ts
source_sha256: 9fe71ba0c078f187a9367a95ecddc0e78e59410a3ee94577dc3f53ad72054f90
context_sha256: 348b35110beed4c0a3453e7eb7b06af970a1b2b8de950e43f666246ea8fd0f9d
generated_at: 2026-12-15T06:15:54.744562+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/top-up.test.ts

## Purpose
Integration tests for topping up an order's stock hold after a parcel was lost. They cover `inventoryService.reserveMoreForOrder` and `releaseTopUpForOrder` against a real test database. The tests pin down these rules:
- Free shelf units are reserved, and units held for another order are never taken.
- Units the shelf can't cover are claimed outside the (closed) backorder cap.
- A hold that already ended is reopened as `committed`.
- Giving the top-up back ends the hold `shipped`, not `released`.

## Key elements
- `setupTestDb()`: called once at module level to set up the test database.
- `anOrderId()`: builds a unique, valid-looking order id from a file-local counter, with a fixed-width hex suffix.
- `productWith(shelf)`: creates a product with `shelf` units on hand and the default backorder cap of 0. It returns the id as a string.
- `shippedOrder(productId, quantity)`: runs reserve, commit, then `shipLinesForOrder` in a transaction. It returns the order id.
- `levelOf`, `holdOf`, `itemsOf`, `statusOf`: read helpers.
  - `levelOf` returns the stock level's `onHand`, `reserved`, `available` and `backordered`.
  - `holdOf` returns the hold's status, `committedAt` and items (quantity and kind).
  - `itemsOf` and `statusOf` pick one part of `holdOf`.
- `topUp(orderId, productId, quantity)`: calls `reserveMoreForOrder` in one `withTransaction`.
- `describe('reserveMoreForOrder')` checks that:
  - the shelf is reserved and nothing is owed when it covers the parcel;
  - a `shipped` hold is reopened as `committed`, keeping its original `committedAt`;
  - the shortfall is claimed as `backorder` items outside the closed cap;
  - the ledger records the shortfall with reason `owed`, not `backorder`;
  - an owed claim passes the closed cap, while a new `spill` sale of the same product is still refused;
  - units held for another order are never taken;
  - an open hold grows rather than being replaced;
  - a product with no stock level returns `shelf: 0, owed: 0` without failing.
- `describe('releaseTopUpForOrder')` checks that releasing the shelf and backorder parts zeroes `reserved` and `backordered` and leaves the hold `shipped`.

## Relationships
- Calls `inventoryService` (`src/modules/inventory/services/index.ts`) for `reserveForOrder`, `commitForOrder`, `shipLinesForOrder`, `receive`, `reserveMoreForOrder` and `releaseTopUpForOrder`.
- Reads state through `stockLevelRepository`, `reservationRepository` and `stockMovementRepository` from `src/modules/inventory/repository.ts`. The ledger search passes `UNSCOPED` from `src/infrastructure/persistence/create-repository.ts`.
- Uses `withTransaction` from `src/infrastructure/runtime/database.ts` to supply sessions.
- Uses `createProduct` from `src/modules/products/tests/factories.ts` and `removeLevel` from `src/modules/inventory/tests/factories.ts` for fixtures.
- Uses `setupTestDb` (`tests/support/setup-test-db.ts`) and `testCallerContext` (`tests/support/callers.ts`) for test infrastructure. The caller context is passed to `receive`.

## Notes
- Only the 'a hold that ended shipped' tests assert that `committedAt` is preserved, which is how the "keeps its place in the paid queue" rule is checked.
- The "owed" ledger reason is deliberately distinct from a preorder's `backorder` reason.
- The header links to `docs/modules/inventory-reservations.md#owed-after-a-loss` for the domain rules.
