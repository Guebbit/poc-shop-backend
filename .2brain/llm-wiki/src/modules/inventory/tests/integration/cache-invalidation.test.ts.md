---
source: src/modules/inventory/tests/integration/cache-invalidation.test.ts
source_sha256: a79c2f01a1d0608c01605add21ae5685235792710cd8651a942e20b8ee72c7c0
context_sha256: 53dcaaa0e75762e7990042832a153b3316f23dd56cd3228184d996bb9926612f
generated_at: 2026-12-19T11:32:01.609657+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/cache-invalidation.test.ts

## Purpose
Integration tests pinning down what stock writes do to the cache. Stock writes (receipt, adjustment, sweep, a return's restock) must not clear the `products` cache tag, because the product response carries no stock. They must delete the per-product availability entry of every product they move, once per line of a multi-line checkout.

## Key elements
- **`jest.mock('@infrastructure/adapters/cache', ...)`**: keeps the real module but replaces `invalidateCacheTagsLogged` and `deleteCacheValues` with `jest.fn` resolving to `undefined`. The comment says it is a replacement rather than `jest.spyOn` because a CommonJS namespace import exposes a non-configurable getter, and points to `tests/support/ports.ts`.
- **`setupTestDb()`**: sets up the test database for the file.
- **`beforeEach` / `afterEach`**: clear the two cache mocks before each test and call `jest.restoreAllMocks()` after each.
- **`anOrderId()`**: returns a distinct, syntactically valid order id per call (a fixed prefix letter followed by a 23-digit zero-padded hex counter).
- **`entryKeyOf(product)`**: builds the availability cache key, `availability:<productId>`.
- **Test group "the products cache tag, left alone by stock writes"**: an `it.each` over three writes:
  - `inventoryService.receive`
  - `inventoryService.adjust`
  - `restockReturnedLines` inside `withTransaction`, followed by `forgetAvailability`
  
  Each asserts `invalidateCacheTagsLogged` was not called with `['products']`.
- **Test group "a multi-line checkout clears the availability entry of every line"**:
  - **Every line**: reserves three products through `reserveForOrder`. It expects `held` to be true, expects `deleteCacheValues` to have been given every product's availability key, and checks the last product's `reserved` counter is 1.
  - **Failed give-back**: sorts two products by id, since lines are taken in product-id order. It drains the higher-id product's stock with `adjust(-3)` so that line is refused. It makes `reservationRepository.claimStatus` reject with `release down`. It then expects `held` to be false and the already-taken product's availability key to still be cleared.

## Relationships
- `src/infrastructure/adapters/cache.ts`: the module whose `invalidateCacheTagsLogged` and `deleteCacheValues` are mocked and asserted on.
- `src/infrastructure/runtime/database.ts`: supplies `withTransaction`, used to wrap the return restock.
- `src/modules/inventory/services/index.ts`: supplies `inventoryService`, the system under test (`receive`, `adjust`, `restockReturnedLines`, `forgetAvailability`, `reserveForOrder`).
- `src/modules/inventory/repository.ts`: supplies `reservationRepository`, which is spied on to force a failure during give-back.
- `src/modules/products/tests/factories.ts`: `createProduct` seeds products with `onHand` stock, and `countersOf` reads their counters.
- `tests/support/callers.ts`: supplies `testCallerContext`, passed to `receive` and `adjust`.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb`.

## Notes
- The file imports from `@tests/setup-test-db` and `@tests/callers`, and imports `@modules/products/tests/factories` in two separate statements.
- In the failed give-back test, `deleteCacheValues` is cleared again after setup. This makes the setup `adjust` call's deletions invisible to the assertion.
- The "every line" test uses `arrayContaining`. It does not assert that each key is deleted exactly once, even though the module doc says "once per line".
