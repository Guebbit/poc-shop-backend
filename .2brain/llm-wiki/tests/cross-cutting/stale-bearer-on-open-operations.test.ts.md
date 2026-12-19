---
source: tests/cross-cutting/stale-bearer-on-open-operations.test.ts
generated_at: 2026-12-19T12:33:48.347916+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/stale-bearer-on-open-operations.test.ts

## Purpose
A cross-cutting test that checks one contract rule. A stale bearer token gets 401 `invalid_token` on operations that accept a sign-in (`getAuth`). It must never get that challenge on operations the spec declares `security: []`, such as the config read. A client holding an old token still has to be answered there. The test reads the list of open operations from the bundled spec, so a newly declared open operation is covered automatically.

## Key elements
- `SpecDocument`: a minimal type for the part of the parsed spec used (`paths` → verb → `security`).
- `METHODS`: the HTTP verbs the test can send (`get`, `post`, `put`, `patch`, `delete`).
- `STALE_BEARER`: `Bearer stale.bearer.token`. It is neither a JWT nor an `sk_` key, so no resolver accepts it.
- `INVALID_TOKEN`: the expected challenge string, `Bearer error="invalid_token"`.
- `spec`: the root `openapi.yaml`, located via `REPO_ROOT`, read and parsed with `yaml`.
- `openOperations`: every operation whose `security` is an empty array. Each `{param}` segment in its route is replaced with a 24-character string of zeros to form a requestable URL.
- Test cases:
  - Sanity check: `openOperations` is non-empty and includes `/config`. This stops an empty parse from letting every case pass without sending a request.
  - `it.each` over the open operations: sends the stale bearer, with an empty `{}` body for non-GET methods. It asserts the `www-authenticate` header is not `Bearer error="invalid_token"`.
  - Canary: `GET /notes` with the same bearer must return 401 with the `invalid_token` challenge. This shows the bearer really is rejected where a sign-in is accepted.

## Relationships
- `tests/support/http.ts`: provides `api()`, the request client the tests use against the real mounted chain. The import is aliased `@tests/http`.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module load to prepare the test database. The import is aliased `@tests/setup-test-db`.
- `tests/support/paths.ts`: provides `REPO_ROOT`, used to locate `openapi.yaml`.
- `tests/support/api.ts`: not imported by this file. It is only a graph neighbor.

## Notes
- The test only asserts that the `www-authenticate` header is not the `invalid_token` challenge. It does not check the status code or body of the open operations.
- The canary is what shows the stale bearer would be refused elsewhere. Without it, a bearer that was never actually bad would pass every other case.
- It references `docs/understand/security.md#where-token-verification-happens` for background.
