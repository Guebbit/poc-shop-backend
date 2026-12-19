---
source: src/modules/inventory/tests/integration/availability-cache.test.ts
generated_at: 2026-12-19T11:31:30.057361+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/tests/integration/availability-cache.test.ts

## Purpose
Integration test that checks the per-product availability cache (60-second TTL). It checks that every change to a product's stock or state clears that product's entry, so the next read shows the new answer. A stale `in_stock` answer would otherwise lead to a sale that checkout then refuses. The routes, service, stock funnel, outbox and listeners are real. Only the cache adapter's value functions are replaced.

## Key elements
- `mockEntries`: a `Map` standing in for the cache. It stores each key's value and the TTL it was stored with. It is cleared before each test.
- `jest.mock('@infrastructure/adapters/cache')`: replaces `getCacheValues`, `setCacheValue` and `deleteCacheValues` with Map-backed versions and keeps the rest of the real module. Without Redis the real adapter misses on every read, so a test against it would prove nothing.
- `keyOf(id)`: builds the cache key `availability:<id>`.
- `setOnProduct(id, fields)`: edits `purchasable` or `releaseDate` directly in storage, so no event announces the change.
- `readAs`, `statusOf`, `availabilityOf`: helpers that `GET /products/:id/availability` as a guest or with a bearer token. They return the response, the status or the `availability` string.
- Test cases in `describe('the availability entry')`:
  - TTL is 60 seconds on a miss, and a hit does not read the database.
  - A stock adjustment clears only the adjusted product's entry.
  - Editing a product off sale (`purchasable: false`) clears its entry through the outbox.
  - Soft-delete and restore each clear the entry.
  - An order placed with an upper-cased product id clears the entry.
  - `inventoryService.forgetAvailability([id])` clears the entry even for a product with no level row.
  - A payment that serves a preorder clears the entry only when `inventory.backorder_allocated` is delivered, not when `commitForOrder` runs.
  - After the entry is dropped, a release date that has passed shows `in_stock`.
  - A guest never gets a hidden product from a cache hit, but an admin still does.
  - An unparseable entry counts as a miss and is rebuilt.

## Relationships
- `tests/support/setup-test-db.ts`: `setupTestDb()` sets up the test database. `seedStartingRates` from the tax-rules factories runs before each test.
- `tests/support/http.ts`: `api()` and `authenticateAs('admin')` send the requests.
- `tests/support/callers.ts`: `testCallerContext` is passed to `inventoryService.receive`.
- `src/kernel/outbox.ts`: `nudgeOutbox` and `settleOutboxNudges` push the outbox relay and wait for it, so listener-driven deletions have run before the assertions.
- `src/infrastructure/runtime/database.ts`: `withTransaction` wraps `commitForOrder`.
- `src/modules/inventory/services` (`index.ts`, which exposes `inventoryService`): the test calls `forgetAvailability`, `setBackorderLimit`, `reserveForOrder`, `receive` and `commitForOrder` on it. `levels.ts` is a neighbor, but the test does not import it directly.
- `src/modules/inventory/tests/factories.ts`: provides `removeLevel`.
- `src/modules/products/tests/factories.ts`: provides `createProduct`, `readProduct` and `saveProduct`.
- `src/modules/tax-rules/tests/factories.ts`: provides `seedStartingRates`.
- `tests/support/api.ts`: no direct use in this file.

## Notes
- After events such as product edit, delete and restore, the tests call `settleOutboxNudges()`. Without it the delete may not have happened yet.
- The preorder test asserts that the payer's transaction leaves the entry in place. A cache delete cannot be rolled back, so only the post-commit event clears it.
- The capital-letters test first checks that the id contains letters. An id with none would not exercise the case.
- The expiry test does not wait 60 seconds. It deletes the entry by hand to simulate expiry.
