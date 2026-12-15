---
source: tests/contract/write-methods-shop.test.ts
source_sha256: ed58d6b3da9bf4511d1c079f24cdb0d84374d1294893bbd6c0d47125e6b16be3
context_sha256: 1478e613e715d799cbe87781de0d17976207e18dd28f039823eb60b182419d66
generated_at: 2026-12-14T15:20:52.008413+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/write-methods-shop.test.ts

## Purpose
The shop's half of the write-method contract suite, run over real HTTP. It checks that empty strings are rejected across shop endpoints, that keyed writes are replayed idempotently, that conditional writes on products honor `If-Match`, and that a public cached read answers 304. Cross-module rules live in `tests/contract/write-methods.test.ts`; the file's `@see` points to `docs/understand/write-methods.md#the-three-verbs-in-one-table`.

## Key elements
- `WriteCase` – tuple type `[method, url, body]` describing one table row.
- `EMPTY_STRING_CASES` – shop endpoints, each with a field that has `minLength: 1` and is sent as `''`. They cover checkout notes, shipping method, address `label` and `phone`, payment `reference`, shipment `trackingCode`, inventory receive/adjust `note`, product `tags` and `categories`, and contact-task `name`.
- `an empty string is never a stored value` – `it.each` over those cases. Each is sent as an authenticated user with a random `Idempotency-Key` and must answer **422**.
- `sendKeyedContact` – helper that posts `/tasks` under the fixed key `located-replay-1`.
- `a bodiless 202 under an Idempotency-Key` – sends the contact request twice. Both calls answer 202, the second has `idempotent-replayed: true`, and its body is empty.
- `stock writes replay under an Idempotency-Key` – `receive` (+5) and `adjust` (−2) on a product created with `onHand: 10`. The retry replays an identical body and the stock moves once.
- `STALE_TAG` (`"1.stale"`) and `conditional writes (RFC 9110 §13.1.1)` – a stale `If-Match` on PATCH and on DELETE gives 412. The PATCH also returns error code `PRECONDITION_FAILED`. A read's `ETag` is then used in a PATCH, which returns 200 with a new `ETag`.
- `a public cached read answers 304 too` – `GET /products/facets` is revalidated with `If-None-Match` and returns an empty 304.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` is called at module level to prepare the test database.
- `@tests/http` (`tests/support/http.ts`): provides `api()`, the HTTP client, and `authenticateAs(role)`, which returns the `bearer` header value.
- `@tests/shopper-routes` (`tests/support/shopper-routes.ts`): `roleReaching({ path })` picks the role used to authenticate each empty-string case.
- `@tests/ids` (`tests/support/ids.ts`): `MISSING_ID` is a placeholder id for the `/orders/...`, `/delivery/...`, `/inventory/...` and `/products/...` rows.
- `@tests/contract` (`tests/support/contract.ts`): imported for its side effect only. It supplies the shared response check that fails a 200 missing a required `ETag` and a 412 that the operation does not declare.
- `@modules/products/tests/factories`: `createProduct` seeds the products used by the stock and conditional-write tests.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.

## Notes
- The shared `Idempotency-Key` header is sent on every empty-string case because the stock and ship endpoints return 400 without it.
- The empty-string cases use `MISSING_ID` and expect 422. Validation therefore has to run before any lookup, since a 404 would otherwise be expected.
- The conditional-write tests check the spec and the server together: the shared contract check fails an undeclared 412 or a missing `ETag`.
