---
source: src/modules/tasks/tests/integration/options-literal-subpath.test.ts
source_sha256: 4b92a138775da1ab6e499daea3d75bbd5dc5fabe078717df488744b0e2bef8fb
context_sha256: a6a7af0b16cd49e3ef795a3f1a004e335a2959d0624998e1a89367993aac869b
generated_at: 2026-12-14T14:28:56.970735+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/integration/options-literal-subpath.test.ts

## Purpose
Integration test asserting that an `OPTIONS` request to the literal sub-path `/tasks/summary` is matched to that literal route rather than the templated sibling `/tasks/{id}`. The sibling's methods therefore don't leak into the `Allow` header. The general rule is owned by a separate test, `tests/integration/method-not-allowed.test.ts`. This file covers the one literal/templated pair that the `tasks` module owns.

## Key elements
- `setupTestDb()`: called at module level to set up the test database for the suite.
- `describe('OPTIONS on a literal sub-path')` with one test, `lets /tasks/summary win over its templated sibling`. It sends `api().options('/tasks/summary')` and expects `response.headers.allow` to equal exactly `'GET, HEAD, OPTIONS'`.

## Relationships
- `@tests/http` (`tests/support/http.ts`): provides `api()`, the helper used to issue the `OPTIONS` request.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb()`, which prepares the database for the test.
- `tests/support/api.ts` is a graph neighbor, but this file doesn't import it directly.

## Notes
- The `Allow` value is compared as an exact string, so both the method set and its order matter.
- The test passes only if `/tasks/summary` resolves to the literal route. It would fail if the templated `/tasks/{id}` sibling's methods appeared in `Allow`.
