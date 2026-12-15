---
source: src/modules/cart/tests/integration/upsert-retry.test.ts
source_sha256: c5d1ab210a1ebd81ff6d12f5706cdcdb0a60c9ac00ba60a949086beefb28e0ea
context_sha256: 0cc4a14106af77df67976156f18f84e6b5fcb8e96ad63a5b9f0800b2f8035455
generated_at: 2026-12-14T12:26:48.872764+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/upsert-retry.test.ts

## Purpose
Integration tests for the retry budget of `cartRepository.upsertLine`, the bound the repository comment calls "a pathological loop". Races can't reliably exhaust that budget, so these tests force it by stubbing `cartModel.findOneAndUpdate` to fail or miss on demand. They check that a duplicate-key loss is retried and applies the increment once, that the loop is capped at three attempts and throws when exhausted, and that an exhausted add writes nothing.

## Key elements
- `setupTestDb()` and an `afterEach` that calls `jest.restoreAllMocks()`, so spies don't leak between tests.
- `ATTEMPTS` (3): the attempt budget `upsertLine` starts with.
- `duplicateKey()`: builds an error with `code` 11000, the driver's unique-index race error.
- `queryThatSettles(settle)`: a query stub, built with `asStub`, whose `exec()` runs the supplied function.
- `cartWithLine(quantity)`: creates a user and a product, then adds that quantity to the cart. It returns `{ userId, productId }`.
- `stateOf(userId, productId)`: reads the cart through `findByUserId` and returns the product's `quantity` and the cart's `__v`.
- `describe('upsertLine under a lost unique-index race')`:
  - A single duplicate key is retried. The result is `outcome: 'changed'`, the quantity is 5 (2 + 3), and the version rises by exactly 1.
  - Persistent duplicate keys give up after exactly 3 calls. The `code: 11000` error is rethrown and the state is unchanged.
  - A non-duplicate error (`connection reset`) is not retried. `findOneAndUpdate` is called once.
- `describe('upsertLine when the atomic add keeps missing a line that has room')`:
  - A permanent `null` result throws an error matching `exhausted retries` after 3 calls, and writes nothing.
  - Two `null` results followed by the real implementation converge to `outcome: 'changed'` with quantity 5.

## Relationships
- `cartRepository` (`../../repository`) is the code under test. Its `upsertLine(userId, productId, quantity, 'add')` and `findByUserId` are called.
- `cartModel` (`../../model`) is the spy target. Only `findOneAndUpdate` is stubbed, and the real database handles everything else.
- `@modules/users/tests/factories` (`createUser`) and `@modules/products/tests/factories` (`createProduct`) supply the fixture data.
- `@tests/setup-test-db` (`setupTestDb`) provides the test database lifecycle.
- `@tests/stub` (`asStub`) casts the partial query object to the query type.

## Notes
- The "converges" test uses `mockImplementationOnce` twice. After those two calls the spy falls through to the original `findOneAndUpdate`, so the third attempt performs a real write.
- The `null`-result scenario relies on the repository's follow-up read showing room on the line. The comment in the test says this is what makes each pass decide to retry.
- The concurrent races themselves are tested separately in `tests/integration/concurrency/cart-races.test.ts`.
