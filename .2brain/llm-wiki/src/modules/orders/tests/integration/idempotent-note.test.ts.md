---
source: src/modules/orders/tests/integration/idempotent-note.test.ts
source_sha256: 028bb2f06df6da120bc425f54c464342483391f6edaed8ec7798d16397bc25c5
context_sha256: 7a805a2d84d6963c9321bd2fe0011a49b172c16327b36e924e8caddc13dddf03
generated_at: 2026-12-14T13:30:16.469923+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/integration/idempotent-note.test.ts

## Purpose
Integration test for `POST /orders/{id}/timeline/notes` when called with an `Idempotency-Key`. It checks that a retry with the same key replays the first response instead of writing a duplicate note, and that a new key still writes a new note.

## Key elements
- `leave(orderId, bearer, key, text)`: sends the POST with the `Authorization` and `Idempotency-Key` headers and a `{ text }` body.
- `noteCount(orderId)`: counts the order's `note_added` timeline rows through `timelineOf`.
- `seed()`: creates a regular user, a product, and a `paid` order. It also authenticates an `admin` and returns `{ orderId, bearer }`.
- Test 1, "writes one note and replays its answer to a retry":
  - Sends the same request twice with key `note-key-1`.
  - Expects `201` on both responses.
  - Expects the retry to carry the header `idempotent-replayed: true` and a body equal to the first body.
  - Expects exactly 1 note row.
- Test 2, "writes another note for a new key":
  - Sends the same request twice with `note-key-1`, then once with `note-key-2`.
  - Expects 2 note rows.

## Relationships
- `tests/support/setup-test-db.ts`: provides `setupTestDb`, called at module level to set up the test database.
- `tests/support/http.ts` (imported as `@tests/http`): provides `api`, `authenticateAs` and `authenticateAsRole`. They make the HTTP requests and create the user and the admin bearer used in `seed()`.
- `tests/support/replay.ts`: provides `sendTwice`, which runs the request twice and returns `{ first, retry }`.
- `src/modules/orders/tests/factories.ts` (imported as `../factories`): provides `createOrder`, `toOrderItem` and `timelineOf`. They build the order and its items and read timeline rows.
- `src/modules/products/tests/factories.ts`: provides `createProduct`, which creates the product for the order.
- `src/types/index.ts` (imported as `@types`): provides `OrderStatus`, used to set the seeded order's status to paid.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.

## Notes
- Each test calls `seed()`, so the tests don't share orders or keys. Both tests use the key `note-key-1` on different orders.
- Only the staff (`admin`) bearer is used. The regular user only owns the order.
