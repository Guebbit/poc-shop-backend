---
source: src/modules/orders/tests/integration/model.test.ts
source_sha256: a3f07ae3e946e4d7ef6c46b53f05fe62a6e018d66b0315f52961e93cefc5214b
context_sha256: e10ef2ec80f53e294ba0d64eac91f3ba10b6f8d855687295200a1b871a744e7f
generated_at: 2026-12-14T13:30:49.710484+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/model.test.ts

## Purpose
Integration tests for the orders module's serialization and schema behavior. They check that orders never expose `_id` or `__v` on any response path, whether the order is a hydrated document (`toJSON`) or an aggregate result (`search`). They also cover the `transferInstructions` edge case and guard against embedded-schema indexes leaking into the orders schema.

## Key elements
- **`setupTestDb()`**: sets up the test database for the suite.
- **`order serialization`** (3 tests):
  - A hydrated document's `toJSON` has `id` and no `__v`. Embedded items have no `_id`. The embedded product has `id` and no `_id`.
  - `orderService.search({}, UNSCOPED)` returns aggregate rows that are normalized the same way. `id` is a 24-character hex string, and neither the row, its items, nor the embedded product has `_id`.
  - A scoped `orderService.getById(id, { userId })` returns a real Mongoose document (it has `toJSON`) with the same `_id` as the one created.
- **`transferInstructions`**: a pending `bank_transfer` order with no `transferReference` has no `transferInstructions` in its JSON. No reference is fabricated, and the raw id is not used as a fallback.
- **`embedded product snapshot indexes`**: asserts that no index on `orderSchema` has a path containing `product`. This protects against Mongoose copying a nested schema's indexes onto the embedding schema.

## Relationships
- **`@modules/orders/model`**: `orderSchema` is inspected for its indexes. The `toJSON` behavior under test comes from the order model.
- **`@modules/orders/services`**: the `orderService` it exports is the code under test, called through `search` and `getById`.
- **`@infrastructure/persistence/create-repository`**: provides the `UNSCOPED` marker passed to `search`.
- **`@modules/orders/tests/factories`**: `createOrder` and `toOrderItem` build the fixtures.
- **`@modules/users/tests/factories`**: `createUser` supplies the order's user.
- **`@modules/products/tests/factories`**: `createProduct` supplies the product to snapshot into the order.
- **`@tests/setup-test-db`**: `setupTestDb` provides the database lifecycle.
- **`@tests/stub`**: `asStub` casts aggregate results to a plain record.

## Notes
- Aggregate output is plain JS and bypasses `toJSON`, as `.lean()` does. The module header says it is mapped manually via `applyOrderTransform`.
- `orderItemSchema` sets `_id: false`, because OpenAPI's `OrderItem` is only `{product, quantity}`.
- The index test lives here instead of the generic index suite because it is a fact about this module's schema.
