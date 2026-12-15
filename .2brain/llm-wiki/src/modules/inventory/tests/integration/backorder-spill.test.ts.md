---
source: src/modules/inventory/tests/integration/backorder-spill.test.ts
source_sha256: e418405c4fe935fc5dfa2b3aa13770beea4fe788b72c119f26e0d07aa6d4b958
context_sha256: cd5d41f9f9c7c2da6fe7bd7a2657d495a8e760c8afc91c3c6febcea59d232975
generated_at: 2026-12-15T06:14:35.785981+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/backorder-spill.test.ts

## Purpose
Integration tests for reserving an order line that "may spill": units available on the shelf are reserved as stock, and any remainder is claimed against the product's backorder cap. All of this happens in one transaction. The tests check the stock-level counters and the per-item `kind` recorded on the hold. See `docs/modules/inventory-reservations.md#preorders`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `anOrderId()`: returns a unique, fixed-width hex order id (starting with the letter "f") for each call. Holds are keyed by order id.
- `productWith(shelf, limit)`: creates a product with `onHand: shelf` and `allowBackorder: true`, then sets its backorder limit through `inventoryService.setBackorderLimit` (`null` means no cap). It returns the product id.
- `spilling(productId, quantity)`: builds a reservation line with `spill: true`.
- `levelOf(productId)`: reads `reserved`, `available` and `backordered` from `stockLevelRepository`.
- `itemsOf(orderId)`: reads the hold's items from `reservationRepository` as `{ quantity, kind }` pairs.
- Test cases, all calling `inventoryService.reserveForOrder`:
  - **Fits on the shelf:** the whole line is reserved as `stock` and nothing is owed.
  - **Partly covered:** 2 units come from the shelf and 1 is claimed as `backorder`. The outcome is `held: true` with `owed: [{ productId, quantity: 1 }]`.
  - **Empty shelf:** the whole line is claimed as `backorder`.
  - **Shelf plus cap too small:** the outcome is `held: false` with `shortfalls` (`requested`, `quantityAvailable`). No counters change, and the hold's status is `released`.
  - **Multi-line rollback:** if a later spilling line is refused by its cap, an earlier non-spilling line is also rolled back.
  - **Concurrency:** two checkouts race for the last unit. Both are held, and exactly one unit is owed in total. The final counters are `reserved: 1, backordered: 1`.
  - **Failure injection:** a rejected `reservationRepository.pushItems` rejects the call and leaves the counters untouched. The hold's status is `released`.

## Relationships
- `../../services` (`inventoryService`): the unit under test. The tests use `reserveForOrder` and `setBackorderLimit`.
- `../../repository` (`reservationRepository`, `stockLevelRepository`): the tests read state back from these to assert on holds and counters. In the failure case, a method on `reservationRepository` is spied on and made to reject.
- `@modules/products/tests/factories` (`createProduct`): creates the product fixtures.
- `@tests/setup-test-db` (`setupTestDb`): provides the test database lifecycle.
- `src/modules/delivery/tests/unit/fulfillment.test.ts`: it is a graph neighbor, but this file doesn't import it or interact with it directly.

## Notes
- Order ids must be distinct within the file because holds are keyed by order id. `anOrderId` guarantees this with a module-level counter.
- A refused or failed reservation still leaves a hold record, with status `released`. The tests assert on that status instead of on an absent hold.
- In the failure-injection test, `push.mockRestore()` runs only after the `rejects` assertion, so the spy is not restored if that assertion fails.
