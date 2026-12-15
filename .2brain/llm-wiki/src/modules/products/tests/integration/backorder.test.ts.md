---
source: src/modules/products/tests/integration/backorder.test.ts
source_sha256: 5fa6a2eb4c447b7c66aa57ef9864cc266df44b604a80d451ba845dc026f2ba20
context_sha256: a75bf9cf2f953a9a1c9840a1a0fb9b5bee445280159efa65f6cc007a84b59907
generated_at: 2026-12-14T13:55:43.586358+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/tests/integration/backorder.test.ts

## Purpose
HTTP-level integration tests for a product's `allowBackorder` and `restockDate` fields via `PATCH /products/:id`. They cover writing and reading back the switch and date, the one-year-ahead limit on the date, acceptance of a past date, and the `product.restock_date_changed` outbox events. How a backorder reads (availability) is tested elsewhere, in `src/modules/products/tests/unit/availability.test.ts`.

## Key elements
- `inDays(days)`: returns the shop day (`YYYY-MM-DD`) that many days from now, using `shopDayOf`. This is the format a client sends.
- `stored(day)`: returns the ISO instant of the shop's midnight for that day, using `startOfShopDay`. This is how the date is stored and announced.
- `announced()`: returns the payloads of all `PRODUCT_RESTOCK_DATE_CHANGED` outbox events, ordered by `_id`.
- `describe('PATCH /products/:id')`:
  - Sets `allowBackorder` and `restockDate`, then clears the date with `null`. The cleared response has no `restockDate`, and `allowBackorder` stays `true`.
  - Rejects a date 400 days ahead with 422 and leaves `restockDate` unset in the DB.
  - Accepts a date 5 days in the past with 200 and echoes it back. The test title says the product then reads sold out.
- `describe('... restockDate announcements')`:
  - A date that is set, moved, then cleared produces three events. The first has only `to`, the second has `from` and `to`, and the third has only `from`. The product id is included in each.
  - Saving the same date again announces nothing.

## Relationships
- `@tests/http` (`api`, `authenticateAsRole`) sends the requests and supplies an `editor` bearer token.
- `@tests/setup-test-db` (`setupTestDb`) sets up the test database.
- `products/tests/factories` (`createProduct`) seeds products. One test passes a stored `restockDate`.
- `products/model` (`productModel`) is used to check that nothing was written after a rejected date.
- `products/events` supplies the `PRODUCT_RESTOCK_DATE_CHANGED` event name.
- `kernel/outbox` (`outboxEventModel`) is queried to read the emitted events.
- `modules/shop` (`shopDayOf`, `startOfShopDay`) does the shop-day conversions.

## Notes
- Clients send dates as `YYYY-MM-DD`. Storage and event payloads use the shop-midnight ISO instant. The tests compare against `stored(...)` for events and `inDays(...)` for responses.
- Past dates are valid input. Only dates more than a year ahead are refused.
- The 422 test shadows the helper name `stored` with a local variable. This is harmless there.
