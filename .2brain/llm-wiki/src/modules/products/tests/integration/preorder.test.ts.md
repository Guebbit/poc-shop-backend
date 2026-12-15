---
source: src/modules/products/tests/integration/preorder.test.ts
source_sha256: 500284d41525e8470db01fee4c8b32981a137c2c78e20f89844b2b2209688a12
context_sha256: e84f6c40aa68c6bcd085b39bb3b3bbd2b5e19a51ea78c7e0d6eeb94fbf6e9fdb
generated_at: 2026-12-14T13:56:38.686096+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/preorder.test.ts

## Purpose
HTTP-level integration tests for a product's `releaseDate`. They check that a future date reads as a preorder (decided by `availability`, not the product), that the date is bounded to a year ahead, and that changing it writes a `product.release_date_changed` event to the outbox in the same transaction as the edit. The header links to `docs/modules/products.md#preorder`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `inDays(days)`: returns the shop day (`YYYY-MM-DD`) `days` from now, using `shopDayOf`. This is the format a client sends.
- `stored(day)`: returns the ISO instant of the shop's midnight for that day, using `startOfShopDay`. This is the form the factory takes and the form the event payloads carry.
- `announced()` and `announcedPayloads()`: read `outboxEventModel` rows named `PRODUCT_RELEASE_DATE_CHANGED`, sorted by `_id`, and return the rows or just their payloads.
- `GET /products/:id`: a future release date is returned as the shop day string.
- `PATCH /products/:id releaseDate` tests, all run as an `editor`:
  - Setting a date and then clearing it with `null`. The response omits `releaseDate` after clearing. The payloads are `{productId, to}` and then `{productId, from}`.
  - Moving a date writes a single event with `from` and `to`.
  - Sending the day already stored writes no event.
  - A date 400 days ahead returns 422 and writes no event.
  - A past date returns 200 and reads back as that day.
- Shop-midnight storage: an `it.each` over the Rome DST days `2026-03-29` and `2026-10-25`. Their stored instants are `2026-03-28T23:00:00.000Z` and `2026-10-24T22:00:00.000Z`. It checks the response, the stored value read through `productService`, and a later GET.
- An ISO instant such as `2027-01-05T10:00:00.000Z` is refused with 422, because "a promise is a day".

## Relationships
- `@tests/http` (`tests/support/http.ts`): provides `api()` and `authenticateAsRole`.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb`.
- `products/tests/factories`: provides `createProduct`, used with an optional `releaseDate`.
- `@kernel/outbox` (`src/kernel/outbox.ts`): provides `outboxEventModel`, which the tests query to verify the events.
- `products/events`: provides the `PRODUCT_RELEASE_DATE_CHANGED` name.
- `products/services` (`src/modules/products/services/index.ts`): provides `productService`, used to inspect the stored `Date` in the DST tests.
- `@modules/shop` (`src/modules/shop/index.ts`, with the logic in `service.ts`): provides `shopDayOf` and `startOfShopDay`, the day and instant conversions.

## Notes
- The tests are tied to the shop's timezone (Rome, per the DST comment). The expected instants are hard-coded UTC values.
- The 422 cases check that nothing was written to the outbox, which confirms the rejection happens before any event is emitted.
- The spec for `availability` is not tested here. Only the stored and returned date is.
