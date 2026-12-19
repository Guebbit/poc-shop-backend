---
source: src/modules/api-keys/tests/contract/api-keys.contract.test.ts
source_sha256: f299afeb06bcb9d33adf496a9d9adeac5f48d6f5f88f6f6e06dc8afd61cdd4c7
context_sha256: 02dfc9e4e2683acf59fb29cdbdc26ab75609d6a2560d62fb791b2b24a0313528
generated_at: 2026-12-19T11:20:49.043457+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/tests/contract/api-keys.contract.test.ts

## Purpose
Contract tests for the `/api-keys` admin surface (list, read, mint, revoke) checked against the bundled `openapi.yaml`. Every route requires a human session (`bearerAuth`). Credentials minted here are exercised against other routes in `tests/cross-cutting/`, not in this file. The one exception is a single test that uses a minted key to read `/users`.

## Key elements
- `setupTestDb()`: sets up the test database for the suite. `afterEach` resets timers with `jest.useRealTimers()`.
- `beforeEach`: calls `accessService.ensureTenant(DEPLOYMENT_TENANT_SLUG, 'Contract test site')`. A real login only resolves `caller.tenantId` once the deployment tenant exists.
- `ahead(days)`: returns an ISO expiry that many days from now. `IN_A_WEEK()` returns a valid expiry one week out.
- `mintOne(bearer)`: mints a credential and returns its id.
- `describe('GET /api-keys')`: covers these behaviors.
  - Lists never include a `secret`.
  - Items have `status: 'active'` and `actions: { revoke: true }`.
  - `maxExpiresAt` is more than 364 days out.
  - A comma-separated `sort` such as `-lastUsedAt,expiresAt` returns 200, and `sort=name` returns 422.
- `describe('GET /api-keys/:id')`: covers these behaviors.
  - A read returns the status and no secret.
  - `actions.revoke` goes from `true` to `false` after the key is deleted.
  - An unknown id and a malformed id both return 404.
- `describe('POST /api-keys')`: covers these behaviors.
  - Minting returns 201 with a one-time `secret` that starts with `sk_`, and the response has `Cache-Control: no-store`.
  - A key minted with `read:User` can call `GET /users`.
  - A 422 `VALIDATION_ERROR` on `permissions` is returned when the caller asks for `read:ObservabilitySnapshot`, a platform-scope permission an admin lacks.
  - An empty permissions list returns 422.
  - A missing `expiresAt` returns 422.
  - A past `expiresAt` returns 422 on the field `expiresAt`.
  - An expiry 367 days out returns 422, and one 360 days out returns 201.
  - A session older than `reauthWindowSeconds('critical')` returns 401 `REAUTH_REQUIRED`.
- `describe('DELETE /api-keys/:id')`: a revoke returns 204. An id outside the admin's reach returns 404.

## Relationships
- `@tests/http` (`tests/support/http.ts`): provides `api()` and `authenticateAsRole('admin')`, which return the bearer token used in every request.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb`.
- `@tests/contract` (`tests/support/contract.ts`): imported for its side effects, presumably registering the OpenAPI contract matchers. The file doesn't show what it does.
- `@tests/clock` (`tests/support/clock.ts`): `freezeDate` and `advanceDate` push the session past the re-auth window.
- `@kernel/config` (`src/kernel/config.ts`): `reauthWindowSeconds` supplies that window length.
- `@modules/access` (`src/modules/access/index.ts`): exports `accessService` and `DEPLOYMENT_TENANT_SLUG`, used to create the tenant before each test.
- `tests/support/api.ts` is a graph neighbor, but this file doesn't import it directly. `src/modules/access/services/index.ts` is another neighbor not imported directly.

## Notes
- The tenant setup mirrors the `webhooks` contract suite, per the in-file comment.
- Admin is unrestricted in tenant scope but not platform scope. That is why the over-reaching permission test uses a platform permission.
