---
source: src/modules/cart/tests/integration/checkout-stock-moved.test.ts
source_sha256: 2a6e1d00a08d964dbf97721795647873b65fafad7d5bbe709134cbd614c9b9c6
context_sha256: bdde7d1e88e90fcd5cf2687f4349ac031ad0aec1ac7fcf8480450e03cb3d0ed3
generated_at: 2026-12-14T12:23:34.040067+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/checkout-stock-moved.test.ts

## Purpose
Integration test suite verifying checkout behavior when stock changes after a line was added to the cart (e.g. another buyer, staff adjustment). It asserts that checkout's pre-flight and the hold (`reserveForOrder`) read the `stocklevels` ledger, so a change made behind the cart's back can neither oversell nor falsely refuse.

## Key elements
- `setupTestDb()` and a `beforeEach` that calls `resetDomainEvents()` and `registerCheckoutModules()` for a clean state per test.
- `shopperBuyingThree(onHand)`: helper that creates a user with an address, a product with the given `onHand`, adds 3 units to the cart, and sets the shipping method to `'pickup'`.
- `levelOf(productId)`: helper that reads `{ onHand, reserved }` from the stock level row through `stockLevelRepository.findByProductId`.
- Test suite "the level moves after the line was added to the cart":
  - Level forced to `onHand` 2: `orderConfirm` fails with `CART_INSUFFICIENT_STOCK`, no order is created, and the level stays `{ onHand: 2, reserved: 0 }`.
  - Same case: the refusal's `details.lines` names the product with `productId`, `title`, `requested: 3` and `quantityAvailable: 2`.
  - Level forced to exactly 3: checkout succeeds and the level becomes `{ onHand: 3, reserved: 3 }`.
  - Level forced to `onHand` 10 with `reserved` 8: checkout fails and the level is unchanged.

## Relationships
- `src/modules/cart/services/index.ts`: `cartService` is the code under test; the file calls its `addItemById` and `orderConfirm`.
- `src/modules/cart/repository.ts`: `cartRepository` is used to set up the cart (shipping method set to `'pickup'`).
- `src/modules/inventory/tests/factories.ts`: `forceStockLevel` and `stockLevelRepository` alter and read the stock ledger. The inventory repository itself (`src/modules/inventory/repository.ts`) is not imported directly.
- `src/modules/products/tests/factories.ts`, `src/modules/users/tests/factories.ts`, `src/modules/addresses/tests/factories.ts` and `src/modules/orders/tests/factories.ts` supply fixtures: `createProduct`, `createUser`, `giveAddress` and `countOrders`.
- `src/kernel/events.ts`: `resetDomainEvents` clears event state between tests.
- `tests/support/checkout-modules.ts`, `tests/support/setup-test-db.ts` and `tests/support/callers.ts` provide `registerCheckoutModules`, `setupTestDb` and `testCallerContext`.

## Notes
- `forceStockLevel(productId, onHand, reserved)` writes the ledger directly, bypassing the cart, to simulate stock moving after the item was added.
- Failures are asserted through the result object (`result.success`, `errors[0].code`), not through thrown exceptions.
