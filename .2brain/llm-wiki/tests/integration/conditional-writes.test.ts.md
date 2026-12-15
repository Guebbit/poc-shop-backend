---
source: tests/integration/conditional-writes.test.ts
source_sha256: 50cf404f2930fe37a80c305b545b4fa0a43bcdb3f87f046f2576cc77ab12f077
context_sha256: 4bb7b8bb5d81373019f0059d09aeebfadc65907a0d3da817510ab59297e41c0a
generated_at: 2026-12-14T15:35:22.953377+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/conditional-writes.test.ts

## Purpose
End-to-end integration test for conditional writes (RFC 9110 §13.1.1) on versioned rows. It checks that item reads carry an `ETag`, that PUT/PATCH/DELETE honour an optional `If-Match`, and that a stale tag yields 412 `PRECONDITION_FAILED` without the write landing. It runs through the real app because the behaviour spans the item controller, the update/delete controllers, the repository (check and fence), and the error interpreter. Products and orders are covered here. A sibling file, `conditional-writes-core.test.ts`, covers users, the caller's own account, webhook subscriptions and languages.

## Key elements
- `Resource` interface: describes one versioned resource so the same tests can drive it. It has `name`, `collection`, `seed()`, optional `readyToDelete()`, `edit(n)`, `expected(n)`, `stored(id)` and optional `deleteQuery`.
- `RESOURCES`: the two configured resources.
  - Product: edits `tags`.
  - Order: edits `email`, and must be forced to `canceled` before a hard delete.
- `storedRevision(collection, id)`: reads the raw `editRevision` counter straight from the Mongo collection.
- `etagOf(response)`: returns the `ETag` header and throws if it is missing.
- `editPartOf(response)`: extracts the edit-counter part of the two-part ETag (`"<editRevision>.<digest>"`).
- `describe.each(RESOURCES)('conditional writes on $name')` cases:
  - The ETag on GET is the stored counter plus a digest, and `editRevision` is not in the body.
  - The counter increases by one per edit.
  - A matching `If-Match` writes and returns a new ETag.
  - A stale tag gives 412 `PRECONDITION_FAILED` and the row is unchanged.
  - No header means last writer wins.
  - `*` is accepted.
  - `garbage`, `"unclosed` and `W/"1"` give 412.
  - Of two concurrent edits carrying the same tag, exactly one succeeds (200 and 412).
- `describe.each(RESOURCES)('conditional DELETE on $name')`: a stale tag gives 412 and keeps the row. The current tag gives 204 and the row is gone.
- `describe('PUT')`: checks the same precondition on an order's PUT, which carries only `email`.

## Relationships
- `src/infrastructure/persistence/versioning.ts`: the version/ETag logic under test. The file imports `PreconditionFailedError`, `runWithPrecondition`, `versionOf` and `etagOf` (aliased `etagFor`) from it. The visible portion of the file does not call these imports.
- `tests/support/http.ts` supplies `api()` and `authenticateAs`, which are used to send requests as an admin. `tests/support/callers.ts` supplies `asAdmin` and `callerContextAs`, and `setupTestDb` from `@tests/setup-test-db` provides the test database.
- `src/modules/products/tests/factories.ts` supplies `createProduct`. `src/modules/orders/tests/factories.ts` supplies `createOrder`, `forceOrderStatus`, `toOrderItem`, `readOrder` and `orderRepository`. These seed and read back rows.
- `src/modules/products/model.ts` (`productModel`) reads the stored product tags.
- Also imported are `src/modules/products/repository.ts`, `src/modules/inventory/index.ts`, `src/modules/delivery/services/index.ts`, `src/modules/delivery/tests/factories.ts`, `src/modules/locales/tests/factories.ts` and `src/types/index.ts` (`OrderStatus`, `OrderPaymentStatus`). The visible portion of the file does not use them.

## Notes
- The unconditional path (no `If-Match`) is tested deliberately, to keep the old last-writer-wins behaviour.
- A malformed `If-Match` is treated as a precondition failure (412), never as an absent header.
- The version is the `editRevision` counter, not a timestamp. Its comment says it advances "whatever the clock says".
- The file's header comment says "four versioned resources", but `RESOURCES` lists only two (products and orders). The other two are not defined in this file.
