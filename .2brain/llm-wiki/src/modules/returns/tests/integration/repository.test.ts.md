---
source: src/modules/returns/tests/integration/repository.test.ts
source_sha256: d79a3c2c1104921f689fc2d014ef80c779cb96dfca4c937a16038c08979f175a
context_sha256: c3bb0bf30087a8ef5bae581cccfc7a785292d9c6071a9081f38e67d202f36558
generated_at: 2026-12-14T14:07:16.843249+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/tests/integration/repository.test.ts

## Purpose
Integration tests for the per-order read methods of `returnRepository`, run against a real test database. They check that returns come back oldest first regardless of write order, that a `reason` filter is matched exactly as written, and that a read inside a transaction sees that transaction's own uncommitted write.

## Key elements
- `setupTestDb()`: called at module level to set up the test database.
- `orderWithWriter()`: helper that creates a user (`repository-reads@example.com`), a product (Shirt, 30.00), and a delivered order. It returns `{ orderId, write }`, where `write(reason, createdAt?)` creates a `requested` return on that order via `returnModel.create`. The `createdAt` override is optional.
- `found(reason)`: helper that calls `returnRepository.search({ reason, sort: ['status'] }, {})` and returns `[items.length, meta.totalItems]`.
- Tests in `describe('reading returns by order')`:
  - `findByOrderId` returns an order's returns oldest first, even when written out of order (`other`, `wrong_item`, `defective`).
  - `findByOrderIds([orderId])` also returns oldest first, described in the test as being for the account export.
  - `search` with `reason: 'defective'` returns `[1, 1]`, and `'DEFECTIVE'` returns `[0, 0]`. The filter is therefore case-sensitive, and the page count and total agree under a status sort.
  - Inside `withTransaction`, a return created with `{ session }` is visible to `findByOrderId(orderId, session)`. After the transaction commits, a plain `findByOrderId` also returns one row.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides the DB lifecycle setup.
- `users`, `products` and `orders` test factories (`createUser`, `createProduct`, `createOrder`, `toOrderItem`): build the fixture order.
- `src/infrastructure/runtime/database.ts`: supplies `withTransaction`, which gives the session passed to the repository.
- `src/modules/returns/model.ts`: `returnModel` is used to write return rows directly, bypassing the repository.
- `src/modules/returns/repository.ts`: `returnRepository`, the unit under test (`findByOrderId`, `findByOrderIds`, `search`).
- `src/modules/returns/domain/index.ts`: supplies the `ReturnReason` type.
- `src/types/index.ts`: supplies `OrderStatus` (`delivered` is used).

## Notes
- Ordering tests set explicit `createdAt` dates in 2031 and write them out of chronological order, so the result order comes from the repository's sort and not from insertion order.
- Rows are written through `returnModel` rather than the repository, so the tests isolate the read paths.
