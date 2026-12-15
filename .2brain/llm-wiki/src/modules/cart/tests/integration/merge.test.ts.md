---
source: src/modules/cart/tests/integration/merge.test.ts
source_sha256: 23cf0d89ccc7663dc77a8bbd9410799f84e40d18dc4cba60716de558616bdb52
context_sha256: f68393ea04acd1fb55fe3c822de8815ef8b20a489c6f8af86eef98e550f9be52
generated_at: 2026-12-14T12:25:08.642459+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/merge.test.ts

## Purpose
Integration tests for `cartService.merge`, which folds a guest cart into a signed-in user's cart. The rule matches `POST /cart`, applied line by line. Quantities add up, and a line that can't be taken as asked is answered instead of failing. One bad line never blocks the others. Stock clamps the way `POST /cart/items` does: a short line is added up to what can be bought and a warning is raised, and a sold-out line adds nothing and is warned. The announcement made for lines that could not be added at all is the contract with `notifications`. Every case reads the cart back to check what it actually holds.

## Key elements
- `setupTestDb()` sets up the test database.
- `beforeEach` / `afterEach` call `overrideEnvironment({ NODE_CART_LINE_MAX_QUANTITY: '999' })` and then `resetEnvironmentOverrides()`. This lifts the shop's lower default so cases can reach the contract's 999 ceiling.
- `quantities(userId)` reads the cart through `cartService.get` and returns a `productId → quantity` map.
- `lineOf(product, quantity)` builds a guest line from a product document.
- The `announced` mock is registered with `onDomainEvent(CART_MERGE_REFUSED, …)` after `resetDomainEvents()` in the `merge` describe's `beforeEach`.
- Describe block **"answers one result per submitted line"**:
  - A new product gets a result with no `reason`.
  - A product in both carts is summed, with `reason: 'summed'`.
  - A line stopped at 999 gets `reason: 'capped'`.
  - Results come back in request order, one per line. A removed product gets `reason: 'removed'` and `resulting: 0`.
  - A product listed twice yields two results, and the second sees the first.
  - The merged `cart` is returned alongside the lines.
- Describe block **"stock clamps a line and warns"**:
  - A short line is added up to the available amount, with one `MERCHANDISE_NOT_ENOUGH_STOCK` warning.
  - An exact fit produces no warning (`warnings` is `undefined`).
  - The summed quantity is what's checked against stock.
  - A line the cart already holds above the available stock is never lowered. The test uses `inventoryService.adjust` to reduce stock after adding.
  - A sold-out product adds nothing and warns `MERCHANDISE_OUT_OF_STOCK`. It is not reported as removed, and `announced` is not called.
  - A capped line that is also short keeps the cap's reason and also warns. This case is cut off in the visible content.

## Relationships
- `cartService` (`../../services`) is the unit under test, via `merge`, `get` and `addItemById`.
- `cartRepository` is imported from `../../repository`.
- `CART_MERGE_REFUSED` from `../../events` is the event the tests subscribe to, through `onDomainEvent` / `resetDomainEvents` in `@kernel/events`.
- `overrideEnvironment` and `resetEnvironmentOverrides` in `@infrastructure/config/store` control the line-quantity ceiling.
- `productService` (`@modules/products`) soft-removes products via `removeById(id, false)` to produce the "removed" case.
- `inventoryService` (`@modules/inventory`) changes stock with `adjust`.
- `createProduct` and `createUser` come from the products and users test factories. `giveAddress` comes from the addresses factories.
- `paymentsModule` (`@modules/payments/module`) is imported.
- `@tests/*` helpers (`setup-test-db`, `http`, `callers`, `checkout-modules`) supply the DB, API client, `testCallerContext` and checkout-module registration.

## Notes
- Each case asserts both the returned `lines` / `warnings` and the cart as read back via `quantities`.
- Warnings carry `requested` and `resulting`, and `requested` reflects the summed total, e.g. 7 or 9.
- `warnings` is `undefined`, not an empty array, when there is nothing to warn about.
- `api`, `authenticateAs`, `giveAddress`, `cartRepository`, `registerCheckoutModules` and `paymentsModule` are imported, but no use of them appears in the visible portion.
