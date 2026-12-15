---
source: src/modules/inventory/tests/integration/availability-cache.test.ts
source_sha256: c24a34e53ae4cd99125281da8429cd4f370d10e8fbcd52cbf56c9e0ee8fa8450
context_sha256: 4c12f3a4418ee973028bc2b2bcb1a51f78d702ada67ef420b5a8109760209de7
generated_at: 2026-12-14T12:42:13.381412+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/availability-cache.test.ts

## Purpose
Integration test for the per-product availability cache (60-second TTL) behind `GET /products/:id/availability`. It checks that every change to a product's availability reaches the next reader. That means the right key is cleared, an unrelated product's entry is left alone, and the next read shows the new answer. Without this, a sold-out product could be served as `in_stock` for up to a minute.

## Key elements
- `mockEntries`: a `Map` of key to `{ value, ttlSeconds }`. It backs a `jest.mock` of `@infrastructure/adapters/cache`.
  - `getCacheValues`, `setCacheValue` and `deleteCacheValues` are replaced with Map-backed versions. The rest of the module is the real one (`requireActual`).
  - The mock is needed because with no Redis the real adapter returns `undefined` for every read, so every request would miss.
- `keyOf(id)`: builds the cache key `availability:<id>`.
- `setOnProduct`: edits a stored product directly (`purchasable` or `releaseDate`), so no event is emitted.
- `readAs`, `statusOf`, `availabilityOf`: helpers that read the availability route as a guest or with a bearer token, and return the response, the status or the `availability` field.
- Test cases (`describe('the availability entry')`):
  - The entry is stored with TTL 60 on a miss, and a hit does not touch the database.
  - A stock adjustment clears only the adjusted product's entry.
  - Editing a product off sale (`purchasable: false`) clears the entry, via the outbox.
  - Soft-deleting and restoring a product each clear the entry, via the outbox.
  - Placing an order with an upper-cased product id clears the entry.
  - `inventoryService.forgetAvailability([id])` clears the entry, including for a product with no level row.
  - A preorder payment clears the entry only after the `inventory.backorder_allocated` outbox delivery, not at `commitForOrder`.
  - An expired entry is rebuilt from the database, so a release date that has since passed shows `in_stock`.
  - A hit on an entry built by an admin read never exposes a hidden product to a guest (404), while an admin still gets 200.
  - A non-JSON entry is treated as a miss and rebuilt.

## Relationships
- `tests/support/setup-test-db.ts`: `setupTestDb()` sets up the test database.
- `tests/support/http.ts` and `tests/support/api.ts`: `api()` and `authenticateAs('admin')` send real HTTP requests and supply bearer tokens. The file imports them through the `@tests/http` alias.
- `src/modules/products/tests/factories.ts`: `createProduct`, `readProduct` and `saveProduct` create, read and save products.
- `src/modules/inventory/tests/factories.ts`: `removeLevel` deletes a product's level row.
- `src/modules/inventory/services/index.ts` and `levels.ts`: `inventoryService` provides `forgetAvailability`, `setBackorderLimit`, `reserveForOrder`, `receive` and `commitForOrder`.
- `src/kernel/outbox.ts`: `nudgeOutbox` and `settleOutboxNudges` deliver and wait for outbox events, so the listeners that delete cache entries run.
- `src/infrastructure/runtime/database.ts`: `withTransaction` provides the session for `commitForOrder`.
- `tests/support/callers.ts`: `testCallerContext` is passed to `receive`.

## Notes
- Only the cache adapter is faked. The routes, service, stock funnel, outbox and listeners are real.
- Several tests call `settleOutboxNudges()` before asserting, because product events clear the cache through the outbox.
- The order test asserts that `id.toUpperCase()` differs from `id`, so the upper-casing is actually exercised. It checks that both the original and the upper-cased key are absent.
- The preorder test deliberately checks that the entry survives the transaction itself. A cache delete cannot be rolled back, so it must wait for the committed event.
