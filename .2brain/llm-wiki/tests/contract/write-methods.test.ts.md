---
source: tests/contract/write-methods.test.ts
source_sha256: 4e594b5a64243ad814c29cc02773d20d65d208243bf8a1fedd7fd9cd95ebe1d6
context_sha256: d10457925c35fc25491c000609e6f54f32af9738c3eceffee58d2fe3c0fef9a7
generated_at: 2026-12-14T15:21:01.735360+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/write-methods.test.ts

## Purpose
Contract tests, run over real HTTP, for the cross-module write-method standard: rules that hold across every module's writes (an empty string is never a stored value, a create says where the new thing lives, conditional writes and revalidating reads follow RFC 9110). Rules specific to one module's write live in that module's own tests. The shop's rows live in `tests/contract/write-methods-shop.test.ts`. The file's header points to `docs/understand/write-methods.md#the-three-verbs-in-one-table`.

## Key elements
- `WriteCase`: tuple type `[method, url, body]` for one table row (`post`/`put`/`patch`).
- `EMPTY_STRING_CASES`: table of free-text write fields with `minLength: 1`, each sent as `''` (or `['']`) in an otherwise valid body, so the empty string is the only cause of the 422. It covers notes, `assign-role`, 2FA login, password-reset confirm, and webhook subscriptions.
- `describe('an empty string is never a stored value')`: `it.each` over those cases. It authenticates as `roleReaching({ path: url })`, sends a random `Idempotency-Key` and expects 422.
- `describe('the body media type')`:
  - A PATCH with an undeclared type (`text/plain`) gets 415 with an `Accept-Patch` header and the resource is left unchanged. This covers `/notes/{id}` and `/account`. The `/account` header also lists `multipart/form-data`.
  - `application/merge-patch+json` is applied on PATCH.
  - `application/merge-patch+json` is refused with 415 on PUT.
- `describe('a 201 names the new resource in Location')`: checks `Location` for `/notes/{id}`, `/users/{id}`, `/webhooks/subscriptions/{id}`, and `/account` (signup).
- `STALE_TAG` and `describe('conditional writes')`: a stale `If-Match` on PATCH or DELETE gives 412 (`PRECONDITION_FAILED` on PATCH). A read's `ETag` is accepted on the next write, which returns a different `ETag`.
- `describe('a revalidating read answers 304')`: a matching `If-None-Match` on `GET /notes` and `GET /users` gives an empty 304 that keeps the `ETag`.
- `describe('a public cached read answers 304 too')`: starts with `GET /locales` revalidation. The shown content is truncated here, so the rest is not described.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): `setupTestDb()` is called at module top to prepare the test database.
- `@tests/contract` (`tests/support/contract.ts`): imported for its side effect. The comments say it is the shared response check, which fails a response whose status or headers the OpenAPI spec doesn't declare (such as a missing `ETag` or an undeclared 412 or 304).
- `@tests/http` (`tests/support/http.ts`): provides `api()`, the HTTP client, and `authenticateAs` and `authenticateAsRole`, which return a `bearer` token (and `user`).
- `@tests/shopper-routes` (`tests/support/shopper-routes.ts`): `roleReaching` picks a role that can reach a given path for the empty-string cases.
- `@tests/ids` (`tests/support/ids.ts`): `MISSING_ID` is a non-existent id used in URLs for the PATCH/PUT/assign-role/webhook cases.
- `@modules/users/tests/factories` (`src/modules/users/tests/factories.ts`): `PLAIN_PASSWORD` is used in the signup body.
- `tests/support/api.ts` is a graph neighbor, but no direct use is visible in the shown content.

## Notes
- Each empty-string case sends an `Idempotency-Key` header because a route that requires one answers 400 before it validates the body.
- The 415 tests refer to "Bug W8": a PATCH in another media type used to parse as `{}`, which every all-optional schema accepts.
- The `GET /users` 304 test is marked "Core only" because it is a second `privateNoCache` read with its own spec entry.
- `GET /notes` mounts `privateNoCache`, and `GET /locales` mounts `setCache`.
