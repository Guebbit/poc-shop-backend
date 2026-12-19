---
source: src/modules/returns/tests/integration/repository.test.ts
source_sha256: d79a3c2c1104921f689fc2d014ef80c779cb96dfca4c937a16038c08979f175a
context_sha256: ca852d605e21ca9b2383a61c4848f28bc45acc1d8fa1ec90f6617b13bbd99cdf
generated_at: 2026-12-19T12:08:02.444644+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/integration/repository.test.ts

## Purpose
Integration tests for the per-order reads of `returnRepository`, run against a real test database. They check three behaviors. Returns come back oldest first regardless of the order they were written in. A `reason` filter under a status sort matches the whole value as written. A read inside a transaction sees that transaction's own uncommitted write.

## Key elements
- `setupTestDb()` — called at module level to prepare the test database.
- `orderWithWriter()` — helper that creates a user (`repository-reads@example.com`), a product (Shirt, 30.00) and a delivered order. It returns `{ orderId, write }`. `write(reason, createdAt?)` creates a `requested` EUR return for that order through `returnModel.create`. It sets `createdAt` only when one is passed.
- `found(reason)` — helper that calls `returnRepository.search({ reason, sort: ['status'] }, {})` and returns `[items.length, meta.totalItems]`.
- `describe('reading returns by order')` — contains four tests:
  - `findByOrderId` returns an order's returns oldest first. Rows are written with 2031 dates out of order and come back as `other`, `wrong_item`, `defective`.
  - `findByOrderIds` also returns oldest first. The test's name ties this to the account export.
  - A `reason` filter of `'defective'` finds 1 row with a total of 1, and `'DEFECTIVE'` finds 0 with a total of 0. So the match is case-sensitive, and the page and the total agree.
  - Inside `withTransaction`, a return is created with the session. `findByOrderId(orderId, session)` then sees it, and after the commit a plain `findByOrderId` still returns one row.

## Relationships
- `returnRepository` (`../../repository`) is the code under test: `findByOrderId`, `findByOrderIds` and `search`.
- `returnModel` (`../../model`) is used to write test data directly, bypassing the repository.
- `ReturnReason` (type from `../../domain`) types the `write` helper's `reason` argument.
- `withTransaction` (`@infrastructure/runtime/database`) provides the session for the transaction test.
- `createUser`, `createProduct`, `createOrder` and `toOrderItem` (the users, products and orders `tests/factories`) build the fixtures.
- `setupTestDb` (`@tests/setup-test-db`) sets up the test database.

## Notes
- The ordering tests use fixed 2031 `createdAt` values, so sort order is checked explicitly rather than by insertion order.
- The transaction test creates its return with `lines: []` and `orderNumber: 'N-1'`, not through the `write` helper.
- `orderWithWriter` falls back to the order number `'N-1'` when `order.orderNumber` is unset.
