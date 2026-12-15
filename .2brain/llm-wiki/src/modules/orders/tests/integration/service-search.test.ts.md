---
source: src/modules/orders/tests/integration/service-search.test.ts
source_sha256: 4e52e56ae0ae7096d065ec89880d8e7b5084c6660fcefcae6bc46c3f6a2a16bf
context_sha256: 1169822b0ea996a2cc797e5d9a909ad1fd15bb8e216f7bacb90b49882b766e0a
generated_at: 2026-12-14T13:34:04.588659+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/service-search.test.ts

## Purpose
Integration tests for `orderService.search` and related read helpers. They cover filtering, pagination, the computed totals (`totalItems`, `totalQuantity`, `totalPrice`), and the live `current` image on order lines. The totals are derived by the aggregate pipeline and are never stored on the document. The write half of the service (`create`, `update`, `remove`, …) is covered in `service-crud.test.ts`.

## Key elements
- **`setupTestDb()`**: called at module level to prepare the test database.
- **`describe('orderService.search — derived totals')`**: checks the three computed fields on single-line and multi-line orders.
  - `totalItems` is the number of distinct product lines.
  - `totalQuantity` is the sum of quantities.
  - `totalPrice` is the sum of price × quantity, returned as a string such as `'45.00'`.
- **`describe('orderService.search')`**: covers these cases:
  - default pagination, and an empty result (`totalItems` and `totalPages` are 0);
  - filters by `userId`, `email` (exact and case-insensitive), `paymentMethod` combined with `status` (the admin "awaiting transfer" view), order `id` (an array), and `productId` (embedded product);
  - `page`/`pageSize` paging with `meta.totalPages` and `meta.totalItems`;
  - a scope filter passed as the second argument (`{ userId }`), which is a raw Mongoose filter merged into `$match`;
  - `ownOrderIds` and `findOwnOrders`, which include soft-deleted orders (account export, erasure and timeline);
  - `ownLiveOrderIds`, which excludes soft-deleted orders.
- **`describe('orderService.search — current (live) image')`**: `current` is resolved live from the catalogue product on every read. The branches are an unchanged product, a product whose image changed since purchase, and a deleted product. The visible part of the file shows only the first two tests' setup. The `deleteProduct` and `saveProduct` imports suggest the other branches use them.

## Relationships
- `src/modules/orders/services/index.ts`: provides `orderService`, the unit under test.
- `src/modules/orders/tests/factories.ts`: provides `createOrder`, `orderRepository` and `toOrderItem`. `createOrder` accepts overrides such as `status`, `paymentMethod` and `deletedAt`.
- `src/modules/users/tests/factories.ts`: provides `createUser`.
- `src/modules/products/tests/factories.ts`: provides `createProduct`, `saveProduct` and `deleteProduct`.
- `src/infrastructure/persistence/create-repository.ts`: provides `UNSCOPED`, the "no scope" argument passed to most `search` calls.
- `tests/support/setup-test-db.ts`: provides `setupTestDb` (imported via the `@tests/setup-test-db` alias).
- `src/modules/orders/repository.ts`: not imported directly. The tests exercise it through the service, and its `normalize` step is what adds the derived totals.

## Notes
- `.aggregate()` bypasses the schema's `toJSON`. The repository's `normalize` step is the only thing that puts the totals on a result, so these tests check that every read path runs it.
- Soft-deleted orders are created with a `deletedAt` ISO string.
- Test IDs are compared as strings, for example `String(user._id)`. Order lists are sorted with `toSorted()` before comparison.
- Tests that create multiple users pass explicit unique `email` and `username` values.
