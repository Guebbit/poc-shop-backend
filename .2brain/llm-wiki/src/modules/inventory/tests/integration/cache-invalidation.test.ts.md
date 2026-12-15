---
source: src/modules/inventory/tests/integration/cache-invalidation.test.ts
generated_at: 2026-12-14T12:43:11.610872+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/cache-invalidation.test.ts

## Purpose
Integration tests that pin down what stock writes do to the cache. A stock write (receipt, adjustment, sweep, return restock) must not clear the `products` cache tag, because the product response carries no stock. A write must delete the per-product availability cache entry of every product it moved, including every line of a multi-line checkout.

## Key elements
- **`jest.mock('@infrastructure/adapters/cache', …)`**: spreads the real module and replaces `invalidateCacheTagsLogged` and `deleteCacheValues` with `jest.fn` stubs that resolve. The file replaces them instead of using `jest.spyOn` because a CommonJS namespace import exposes a non-configurable getter, which `spyOn` can't redefine. The comment points to `tests/support/ports.ts`.
- **`setupTestDb()`**: sets up the test database for the suite.
- **`beforeEach` / `afterEach`**: clear the two cache mocks before each test and call `jest.restoreAllMocks()` after each.
- **`anOrderId()`**: returns a syntactically valid, unique order id. It is the letter `c` followed by a 23-digit zero-padded hex counter.
- **`entryKeyOf(product)`**: builds the availability cache key, `availability:<productId>`.
- **"products cache tag" test (`it.each`)**: stock is received, adjusted, or restocked by a return. For each case it asserts `invalidateCacheTagsLogged` was not called with `['products']`. The return case runs `restockReturnedLines` inside `withTransaction`, then calls `forgetAvailability([id])`.
- **"multi-line checkout" tests**:
  - Reserving three products in one `reserveForOrder` call holds the order. The availability keys of all three are passed to `deleteCacheValues`, and the last product's `reserved` counter is 1.
  - If releasing already-taken lines fails, the key of the taken line is still cleared. The test mocks `reservationRepository.claimStatus` to reject. It drains the stock of the line that sorts higher by id, so that line is refused while the lower-id line is taken. The outcome is `held: false`.

## Relationships
- `src/infrastructure/adapters/cache.ts`: the module partly mocked. Its `invalidateCacheTagsLogged` and `deleteCacheValues` are what the assertions inspect.
- `src/modules/inventory/services/index.ts` (`inventoryService`): the system under test. The tests call `receive`, `adjust`, `restockReturnedLines`, `forgetAvailability` and `reserveForOrder`.
- `src/modules/inventory/repository.ts` (`reservationRepository`): `claimStatus` is spied on to simulate a failure.
- `src/infrastructure/runtime/database.ts` (`withTransaction`): supplies the session for the return restock.
- `src/modules/products/tests/factories.ts`: `createProduct` seeds products, and `countersOf` reads their stock counters.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.
- `tests/support/callers.ts`: provides `testCallerContext`, passed to `receive` and `adjust`.

## Notes
- Lines in a checkout are taken in product-id order. The failure test sorts the products by id with `localeCompare(..., 'en')` to know which line is taken and which is refused.
- The failure test calls `mockClear` on `deleteCacheValues` after its setup `adjust`, so only the checkout's deletions are inspected.
- The first checkout test uses `arrayContaining`, so extra deleted keys don't fail it.
- `cache` and `factories` are each imported twice, from separate import statements (the factories import is split across two lines).
