---
source: tests/cross-cutting/search-pagination.test.ts
source_sha256: c60f935d1b57ec164ddbc626a522a6c57e90c0f1aba0d828cf14e1533e7b746e
context_sha256: a107ab019b14a1fc833714ff2c7dcffc0cf77af4313b4160174e8d073db954d1
generated_at: 2026-12-14T15:29:19.325823+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/search-pagination.test.ts

## Purpose
Unit tests for `normalizePagination`, which decides page defaults for every search. The file documents a division of responsibility. `normalizePagination` owns defaults. It does not own bounds. The 1–100 range declared in the API contract is enforced at the edge by `@infrastructure/http/schemas`, which answers out-of-range requests with a 422.

## Key elements
- **`describe('normalizePagination')`** is the only suite. Its cases cover:
  - String parameters (`page: '3'`, `pageSize: '25'`) are coerced to numbers and `skip` is derived (`50`).
  - With no input and no env value, the result is `{ page: 1, pageSize: 10, skip: 0 }`.
  - Empty string and `0` are treated as absent, not as `0`.
  - A page below 1 is floored to 1. This is a structural guard against a negative `skip`, not a policy.
  - A caller-supplied `pageSize` is not capped (`5000` stays `5000`), so the 422 at the edge stays reachable.
  - The env page size (`NODE_SETTINGS_PAGINATION_PAGE_SIZE`) is still bounded: `'5000'` becomes `100`. No request schema validates it.
  - The env page size is used as a fallback when the caller gives none (`'15'` gives `15`). An explicit `pageSize` wins over it.
  - A non-numeric env value makes `normalizePagination()` throw an error that mentions `NODE_SETTINGS_PAGINATION_PAGE_SIZE`.

## Relationships
- Imports `normalizePagination` from `src/infrastructure/persistence/search.ts`, the code under test.
- Imports `setEnvironment` from `tests/support/environment.ts`, which it uses to set or unset `NODE_SETTINGS_PAGINATION_PAGE_SIZE` per test.
- The header comments refer to `@infrastructure/http/schemas`. The test does not import it. It assumes the request layer passes raw caller values through untouched.

## Notes
- Tests that expect the default page size of 10 explicitly unset the env var with `setEnvironment({ ... : undefined })`. Without that, an ambient value would change the result.
- Bounds appear in two places on purpose. Caller values are not clamped here, while the env value is clamped to 100.
- The import paths use aliases (`@infrastructure/...`, `@tests/environment`).
