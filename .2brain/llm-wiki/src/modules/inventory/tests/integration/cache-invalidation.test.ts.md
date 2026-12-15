---
source: src/modules/inventory/tests/integration/cache-invalidation.test.ts
generated_at: 2026-12-15T06:15:03.847873+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/cache-invalidation.test.ts

## Purpose
Integration test asserting what stock writes do to the cache. A stock write (receipt, adjustment, sweep, return restock) must not clear the products response cache, because the product answer carries no stock. A write must delete the per-product availability entry of every product it moved, including every line of a multi-line checkout.

## Key elements
- **`jest.mock('@infrastructure/adapters/cache', ...)`**: keeps the real module but replaces `invalidateCacheTagsLogged` and `deleteCacheValues` with resolving `jest.fn`s. The comment says a CommonJS namespace import has a non-configurable getter, so `jest.spyOn` can't be used. It points to `tests/support/ports.ts`.
- **`setupTestDb()`**: sets up the test database. A `beforeEach` clears both mocks, and an `afterEach` calls `jest.restoreAllMocks()`.
- **`anOrderId()`**: returns a unique, valid-looking order id. It is the letter `c` in front of a counter written in hex and zero-padded to 23 digits.
- **`entryKeyOf(product)`**: builds the availability key, `availability:<productId>`.
- **Describe "the products cache tag, left alone by stock writes"**: an `it.each` over three writes. The writes are `inventoryService.receive`, `inventoryService.adjust` (-2), and `restockReturnedLines` inside `withTransaction` followed by `forgetAvailability`. Each case asserts that `invalidateCacheTagsLogged` was not called with `['products']`.
- **Describe "a multi-line checkout clears the availability entry of every line"**:
  - Reserves three products via `reserveForOrder`. It expects `held` to be true, expects every product's availability key among the `deleteCacheValues` arguments, and expects the last product's `reserved` counter to be 1.
  - Sets up a failed multi-line reservation. Lines are taken in product-id order, so the lower id is taken and the higher id is refused because its stock was adjusted to 0. `reservationRepository.claimStatus` is mocked to reject with "release down", so giving the taken line back fails. It expects `held` to be false and the taken product's availability key to still be cleared.

## Relationships
- `src/infrastructure/adapters/cache.ts`: the mocked module. The test asserts on calls to `invalidateCacheTagsLogged` and `deleteCacheValues`.
- `src/modules/inventory/services/index.ts`: supplies `inventoryService` (`receive`, `adjust`, `restockReturnedLines`, `forgetAvailability`, `reserveForOrder`), the code under test.
- `src/modules/inventory/repository.ts`: supplies `reservationRepository`. Its `claimStatus` is spied on to force a failure.
- `src/infrastructure/runtime/database.ts`: supplies `withTransaction`, which wraps the return-restock write.
- `src/modules/products/tests/factories.ts`: supplies `createProduct` for seeding and `countersOf` for reading reserved counters.
- `tests/support/callers.ts`: supplies `testCallerContext`, passed to `receive` and `adjust`.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb`.

## Notes
- The first suite's return case calls `forgetAvailability` explicitly after the transaction commits. The other writes go through `receive` and `adjust` alone.
- The failure test calls `mockClear()` on `deleteCacheValues` after its setup `adjust`, so only the clears from `reserveForOrder` are checked.
- `anOrderId`'s counter is module-level, so ids are unique only within this file.
- The file's doc comment also lists sweeps among the writes that leave the products cache alone. No test here exercises a sweep.
