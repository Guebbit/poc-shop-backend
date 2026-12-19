---
source: src/modules/cart/tests/integration/merge.test.ts
source_sha256: 0584f7fd2ff67213b2ed9d163a986239bd4106e6b11f35cfa6c5d99baa2c5b5f
context_sha256: 7ef984c1cdb01a9e2ced54ab02257fa41c10ad9c59a2efac7aa4ff061c771f7e
generated_at: 2026-12-19T11:26:03.207403+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/merge.test.ts

## Purpose
Integration tests for `cartService.merge`, which folds a guest cart's lines into a signed-in user's cart. The rule is the same as `POST /cart`, applied line by line. Quantities add up, and a line the cart can't take as asked gets an answer instead of failing the call. One bad line never blocks the others. Stock clamps the way `POST /cart/items` does: a short line is added up to what can be bought and a warning is raised, and a sold-out line adds nothing and also warns. The file also pins down what is announced for lines that could not be added, which is the contract with `notifications`. Every case reads the cart back to check what it actually holds.

## Key elements
- **Setup**
  - `setupTestDb()` sets up the test database.
  - `seedStartingRates` runs before each test.
  - `overrideEnvironment({ NODE_CART_LINE_MAX_QUANTITY: '999' })` raises the shop's lower default line ceiling to the contract's 999. `resetEnvironmentOverrides()` undoes it after each test.
- **`quantities(userId)`** reads the cart via `cartService.get` and returns a `productId → quantity` map.
- **`lineOf(product, quantity)`** builds a guest line from a product document.
- **`announced`** is a `jest.fn()` subscribed to `CART_MERGE_REFUSED`. Domain events are reset before each test.
- **`describe('answers one result per submitted line')`** covers these cases:
  - A new product gets a result with no `reason`.
  - A product in both carts is summed (`reason: 'summed'`).
  - A line stopped at the ceiling is `'capped'`.
  - Results come back in request order, with `'removed'` for a soft-removed product.
  - A product listed twice gets two results, and the second sees the first.
  - The merged `cart` is returned alongside the results.
- **`describe('stock clamps a line and warns')`** covers these cases:
  - A short line is clamped and gets a `MERCHANDISE_NOT_ENOUGH_STOCK` warning with `requested` and `resulting`.
  - An exact fit produces no warnings (`warnings` is `undefined`).
  - The summed quantity is what's checked against stock.
  - A line the cart already holds above stock is never lowered.
  - A sold-out product adds nothing and gets `MERCHANDISE_OUT_OF_STOCK`. It is not reported as removed, and `announced` is not called.
  - A line that is both capped and short keeps the cap's reason.
  - The file continues past this point, and the rest isn't covered here.

## Relationships
- **`../../services` (`cartService`)** is the code under test: `merge`, `get`, `addItemById`.
- **`../../repository` (`cartRepository`)** is imported by the file.
- **`../../events`** supplies `CART_MERGE_REFUSED`. **`@kernel/events`** supplies `onDomainEvent` and `resetDomainEvents` to capture that event.
- **`@infrastructure/config/store`** supplies the environment overrides for the line-quantity ceiling.
- **`@modules/products`** (`productService`) is used to hide a product, and **`@modules/products/tests/factories`** supplies `createProduct` (with an `onHand` stock option).
- **`@modules/inventory`** (`inventoryService`) is used to change stock after a line is already in the cart.
- **`@modules/users/tests/factories`** (`createUser`), **`@modules/addresses/tests/factories`** (`giveAddress`), and **`@modules/tax-rules/tests/factories`** (`seedStartingRates`) supply fixtures.
- **`@modules/payments/module`** and `@tests/checkout-modules` (`registerCheckoutModules`) are imported, as are `@tests/http` (`api`, `authenticateAs`) and `@tests/callers` (`testCallerContext`). `testCallerContext` is passed to `merge`.

## Notes
- Stock shortfalls are warnings, not failures. A line that fits exactly gives no `warnings` at all.
- A sold-out line comes back as `resulting: 0` with an out-of-stock warning, which is distinct from the `'removed'` reason.
- Stock is changed through the inventory service's `adjust` (the ledger the merge reads), not by editing the product.
- Some imports (`giveAddress`, `api`, `authenticateAs`, `registerCheckoutModules`, `paymentsModule`, `cartRepository`) aren't used in the visible portion. They are probably used further down the file.
