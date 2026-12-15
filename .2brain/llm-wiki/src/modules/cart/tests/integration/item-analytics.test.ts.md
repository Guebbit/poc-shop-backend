---
source: src/modules/cart/tests/integration/item-analytics.test.ts
source_sha256: e5c69333cabc82528b671710c4397ee4c228b42d62efccdd612ed2ef9a979593
context_sha256: 935c089dcf13c79da435d70d5dbd0457fb5a802d23e35c46d25dd6a3e2934af6
generated_at: 2026-12-14T12:24:10.336169+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/item-analytics.test.ts

## Purpose
Integration tests for what `POST /cart/items` and `PATCH /cart/items/{productId}` report to usage analytics. The tests pin two rules. A write that changed nothing sends no event. A clamped write reports the units that actually went into the cart, not the number requested.

## Key elements
- **`jest.mock('@infrastructure/observability/analytics')`**: replaces the module with a wrapper around the real one. `emitAnalyticsEvent` becomes a `jest.fn` that calls through to the real function. `jest.spyOn` can't be used here because the swc transform makes CommonJS namespace properties non-configurable.
- **`setupTestDb()`**: sets up the test database. An `afterEach` calls `jest.restoreAllMocks()`.
- **`heldOf(userId, productId)`**: reads the cart from the repository and returns the quantity on that product's line, or `undefined` if there is no line.
- **`sentOf(calls)`**: maps recorded emit calls to `[eventName, properties.quantity]` pairs.
- **`describe('a cart write that changed nothing sends no usage event')`**: expects 0 emits in four cases:
  - POST to a line already at the purchasable maximum (a warning is returned).
  - PATCH to the quantity the line already holds.
  - POST of a sold-out product that has no line (a warning is returned, no line is created).
  - A PATCH that loses a race to an identical write. A one-shot `upsertLine` mock lands the identical write first, then runs the real call.
- **`describe('a clamped cart write reports what it wrote')`**: expects exactly one emit in each case:
  - A new line: `CART_ITEM_ADDED` with the clamped quantity, 3 of 5 requested.
  - A POST that grows a line: `CART_ITEM_UPDATED` with the units added (2), not the new total.
  - A PATCH: `CART_ITEM_UPDATED` with the quantity the line now holds (5 of 8 requested).
- **`describe('a cart write as asked (guard)')`**: runs unclamped add 2, add 1, then PATCH to 5. Each step emits exactly once: ADDED 2, UPDATED 1, UPDATED 5.
- **`describe('the repository says what a line write did')`**: checks that `cartRepository.upsertLine` returns an `outcome` of `created`, `changed` or `unchanged`. It also checks that an unchanged write, whether `'set'` or `'update'`, leaves the cart document's `__v` untouched.

## Relationships
- **`src/infrastructure/observability/analytics/index.ts`**: the module under spy. `emitAnalyticsEvent` is observed through `observePort`.
- **`src/modules/cart/analytics.ts`**: provides `cartAnalyticsEvents` (`CART_ITEM_ADDED`, `CART_ITEM_UPDATED`) for the expected event names.
- **`src/modules/cart/services/index.ts`**: exports `cartService`, whose `updateItemQuantity` and `addItemById` are exercised. `addItemById` is also used to seed lines.
- **`src/modules/cart/repository.ts`**: exports `cartRepository`. Its `upsertLine` is used for the race simulation and tested directly.
- **`src/modules/cart/model.ts`**: `cartModel` is read directly to compare `__v`.
- **`src/modules/users/tests/factories.ts` and `src/modules/products/tests/factories.ts`**: `createUser` and `createProduct({ onHand })` create the fixtures.
- **`tests/support/*`** (`setup-test-db.ts`, `callers.ts`, `ports.ts`, `response.ts`): `setupTestDb` for the database, `testCallerContext` for the caller, `observePort` for observing the port, and `asSuccess` for unwrapping service responses.

## Notes
- The same recording-wrapper mock pattern is used in `merge-effects.test.ts`, per the in-file comment.
- Stock is controlled through `onHand`, which drives the clamping and sold-out cases.
- The guard test calls `observePort` again on each loop iteration. Each step is asserted on its own emit calls.
