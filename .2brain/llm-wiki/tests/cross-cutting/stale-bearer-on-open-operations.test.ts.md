---
source: tests/cross-cutting/stale-bearer-on-open-operations.test.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:38:41.299169+00:00
=======
generated_at: 2026-12-19T06:29:58.750140+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/stale-bearer-on-open-operations.test.ts

## Purpose
<<<<<<< HEAD
A cross-cutting test that checks that a stale bearer token never gets the `invalid_token` challenge on operations whose contract declares `security: []`. Operations that accept a sign-in (`getAuth`) refuse such a bearer with 401 `invalid_token`. Open operations, such as the config read, must still answer a client that holds a stale token. The test finds the open operations by reading the bundled spec, so a newly declared open operation is covered automatically.

## Key elements
- `SpecDocument`: the slice of the parsed `openapi.yaml` this file reads (`paths` → verb → `security`).
- `METHODS`: the HTTP verbs checked (`get`, `post`, `put`, `patch`, `delete`).
- `STALE_BEARER`: `Bearer stale.bearer.token`. It is neither a JWT nor an `sk_` key, so no resolver accepts it.
- `INVALID_TOKEN`: the expected challenge string, `Bearer error="invalid_token"`.
- `spec`: `openapi.yaml` from `REPO_ROOT`, parsed with `yaml`.
- `openOperations`: every operation whose `security` is an empty array. Each entry has `method`, `route`, and a `url` with every `{param}` replaced by a 24-character string of zeros.
- Test cases in the `describe` block:
  - A sanity check that `openOperations` is non-empty and includes `/config`. Without it, an empty parse would make the other cases pass vacuously.
  - A parameterized case per open operation (`it.each`). It sends the stale bearer, with an empty `{}` body for non-GET methods. It asserts that the `www-authenticate` header is not the `invalid_token` challenge.
  - A canary that sends the same bearer to `GET /notes` and expects 401 with the `invalid_token` challenge. This proves the bearer really is bad.

## Relationships
- `tests/support/http.ts`: provides `api()`, which sends requests over the real mounted chain.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module load to prepare the test database.
- `tests/support/paths.ts`: provides `REPO_ROOT`, used to locate the root `openapi.yaml`.
- `tests/support/api.ts`: it is a graph neighbor, but this file does not import it directly. It imports the `@tests/http`, `@tests/setup-test-db` and `@tests/paths` aliases.

## Notes
- The assertion only checks that the `www-authenticate` header is not the `invalid_token` challenge. It does not check that the response is a success, so an open operation may return any status.
- The `000000000000000000000000` placeholder looks like an ID-shaped value. The target resource does not need to exist.
- The `@see` link points to `docs/understand/security.md#where-token-verification-happens`.
=======
A cross-cutting test that checks a stale bearer token never triggers the `invalid_token` challenge on operations whose contract declares `security: []`. Operations that accept a sign-in (via `getAuth`) refuse such a bearer with 401. Open operations, such as the config read, must still answer clients holding a stale token. The open operations are read from the bundled spec, so a newly declared open operation is covered automatically.

## Key elements
- `SpecDocument`: minimal type for the part of the parsed spec used (`paths` → verb → `security`).
- `METHODS`: the HTTP verbs scanned (`get`, `post`, `put`, `patch`, `delete`).
- `STALE_BEARER`: `Bearer stale.bearer.token`, which is neither a JWT nor an `sk_` key, so no resolver accepts it.
- `INVALID_TOKEN`: the expected `www-authenticate` value, `Bearer error="invalid_token"`.
- `spec`: `openapi.yaml` at the repo root, read and parsed with `yaml`.
- `openOperations`: every path/method whose `security` is an empty array. `{param}` segments are replaced with a 24-character zero string so a request can target the route.
- Test cases:
  - Sanity check that `openOperations` is non-empty and includes `/config`. Without it, an empty parse would make the other cases pass vacuously.
  - `it.each` over the open operations. Each is sent the stale bearer, and the `www-authenticate` header must not equal `INVALID_TOKEN`.
  - Canary: `GET /notes` with the same bearer must return 401 with the `invalid_token` challenge. This shows the bearer really is bad.

## Relationships
- `tests/support/http.ts` (imported as `@tests/http`): provides `api()`, used to send requests through the real mounted chain.
- `tests/support/setup-test-db.ts` (imported as `@tests/setup-test-db`): `setupTestDb()` is called at module load to prepare the test database.
- `tests/support/paths.ts` (imported as `@tests/paths`): provides `REPO_ROOT`, used to locate `openapi.yaml`.
- `tests/support/api.ts`: listed as a neighbor, but this file does not import it directly.

## Notes
- The test only asserts that the response header is not the `invalid_token` challenge. It does not check the status or body of open operations.
- Non-GET requests send an empty `{}` body, and GET requests send none.
- Documentation reference: `docs/understand/security.md#where-token-verification-happens`.
>>>>>>> core
