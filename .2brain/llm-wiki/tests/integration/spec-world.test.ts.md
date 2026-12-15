---
source: tests/integration/spec-world.test.ts
source_sha256: 4311153dd0407769709c3a429cc8f46ef3e74007b9f6f24ea073293636a1ae86
context_sha256: f75d9f544167b59dd477a2196bc4060ea4d331779e3e63cf1c47483914216216
generated_at: 2026-12-14T15:50:43.749344+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/spec-world.test.ts

## Purpose
Integration tests for `seedWorld` and `buildUrl`, the helpers that build the "world" of database rows used by the spec-driven request sweeps. They check that only the rows a request names are seeded, and that path parameters resolve to rows by parameter name first and URL prefix second. The file is tagged `// requires-module: payments, orders, products`, and its header comment carries a `@see` reference to `docs/operate/start.md#the-world`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `operationAt(path, pathParameters)`: local helper that builds a minimal `GET` `Operation`. It has no query parameters, no required headers, is not multipart, and requires auth. Only the path and path parameters matter to the tests.
- `describe('seedWorld')`:
  - `/payments/{id}` seeds exactly `orderId`, `paymentId` and `productId`: the named row plus the rows it needs.
  - `/orders`, a collection path that names no row, seeds an empty world.
  - `seedWorld(user, '/orders', ['userId'])` adds the extra row a body names, giving only `userId`.
  - With no path, every row is seeded; the keys include at least `orderId` and `paymentId`.
- `describe('buildUrl')`: for `/orders/{id}/lines/{productId}`, `{id}` resolves to `world.orderId` and `{productId}` to `world.productId`. The comment explains that `/orders/` is the order's prefix, but `{productId}` can only mean a product.

## Relationships
- `tests/support/spec-world.ts`: provides `seedWorld` and `buildUrl`, the code under test.
- `tests/support/spec-walk.ts`: provides the `Operation` type, which `operationAt` constructs.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`, which sets up the DB lifecycle for the tests.
- `src/modules/users/tests/factories.ts`: provides `createUser`, which creates the user passed to `seedWorld`.

## Notes
- The imports use the aliases `@tests/...` and `@modules/...`, which map to the `tests/support` and `src/modules` files listed above.
- Key order is not guaranteed, so the first test sorts keys with `toSorted()` before comparing. The other tests rely on the order or on `arrayContaining`.
