---
source: tests/cross-cutting/stale-bearer-on-open-operations.test.ts
generated_at: 2026-12-14T15:30:11.746527+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/stale-bearer-on-open-operations.test.ts

## Purpose
A cross-cutting test asserting that a stale bearer token (one naming no live session) is never answered with the `invalid_token` challenge on operations whose contract declares `security: []`, such as the config read. Operations that accept a sign-in (via `getAuth`) must still refuse it with 401. The open operations are read from the bundled spec rather than hard-coded, so newly declared open operations are covered automatically.

## Key elements
- `SpecDocument`: minimal typing of the parsed spec (`paths` → verb → `security?`).
- `METHODS`: the HTTP verbs checked (`get`, `post`, `put`, `patch`, `delete`).
- `STALE_BEARER`: `Bearer stale.bearer.token`, which is neither a JWT nor an `sk_` key.
- `INVALID_TOKEN`: the expected challenge string `Bearer error="invalid_token"`.
- `spec`: the root `openapi.yaml`, located via `REPO_ROOT`, read and parsed with `yaml`.
- `openOperations`: every path/method whose `security` is an empty array. `{param}` segments are replaced with a 24-character `0` string to form a request URL.
- Tests:
  - Sanity check: `openOperations` is non-empty and includes `/config`.
  - Per-operation `it.each`: sends the stale bearer to each open operation and expects `www-authenticate` not to equal the `invalid_token` challenge.
  - Canary: `GET /notes` with the same bearer must return 401 with the `invalid_token` challenge.

## Relationships
- `tests/support/http.ts` (`@tests/http`): provides `api()`, used to send requests through the real mounted chain.
- `tests/support/paths.ts` (`@tests/paths`): provides `REPO_ROOT`, used to locate `openapi.yaml`.
- `tests/support/setup-test-db.ts` (`@tests/setup-test-db`): `setupTestDb()` is called at module load to prepare the test database.
- `tests/support/api.ts`: listed as a neighbor, but it is not imported directly in this file.

## Notes
- The sanity check and the canary guard against vacuous passes: an empty spec parse, or a bearer that was never actually invalid.
- The per-operation tests assert only on the `www-authenticate` header, not on status codes. Non-GET requests send an empty `{}` body.
- Documented in `docs/understand/security.md#where-token-verification-happens`.
