---
source: src/modules/payments/tests/integration/options-literal-subpath.test.ts
source_sha256: 2c65c189cc65825cadb4af78bf0de481fd771e3efcadcf3ea5839eadce7fd0f3
context_sha256: a6a7af0b16cd49e3ef795a3f1a004e335a2959d0624998e1a89367993aac869b
generated_at: 2026-12-14T13:45:06.392934+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/options-literal-subpath.test.ts

## Purpose
Integration test checking that, for `OPTIONS` requests, a literal sub-path wins over a templated sibling under the same parent. `/payments/abc/refunds/sync` must resolve to the literal `sync` route, not be read as a refund id under `/payments/{id}/refunds/{refundId}`. The payments contract has the only such pair, so the case lives here. The general literal-over-template rule is covered by `tests/integration/method-not-allowed.test.ts`.

## Key elements
- `setupTestDb()`: called at module level to prepare the test database.
- `describe('OPTIONS on a literal sub-path')`: contains a single test.
- The test sends `api().options('/payments/abc/refunds/sync')` and asserts `response.headers.allow` is exactly `'OPTIONS, POST'`.

## Relationships
- `@tests/http` provides `api()`, the HTTP client used to issue the `OPTIONS` request.
- `@tests/setup-test-db` provides `setupTestDb()`, which sets up the DB for the suite.
- `tests/support/api.ts` is a listed neighbor, but this file does not import it directly. It may be reached indirectly through `http.ts`.

## Notes
- The `Allow` value `'OPTIONS, POST'` shows that the literal `sync` route only supports `POST` (plus `OPTIONS`). If the templated sibling matched instead, the header would differ.
- The id `abc` is arbitrary. It only exercises the templated-parent path.
