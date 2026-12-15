---
source: src/modules/notifications/tests/integration/options-literal-subpath.test.ts
source_sha256: 7fdfdbedc45165bd689830394e1eea0592e1a9376ccb1d6a8eb9ad68ae849bdc
context_sha256: a6a7af0b16cd49e3ef795a3f1a004e335a2959d0624998e1a89367993aac869b
generated_at: 2026-12-14T13:10:40.010190+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notifications/tests/integration/options-literal-subpath.test.ts

## Purpose
Integration test that checks that for an `OPTIONS` request, the literal sub-path `/notifications/read-all` takes precedence over its templated sibling `/notifications/{id}`. The sibling's methods must not appear in the `Allow` header. The general rule is covered by `tests/integration/method-not-allowed.test.ts`. This file covers the one literal/templated pair in the contract that the `notifications` module owns.

## Key elements
- `setupTestDb()`: called at module top level to prepare the test database for the suite.
- `describe('OPTIONS on a literal sub-path')`: contains a single test.
- The test sends `api().options('/notifications/read-all')` and asserts `response.headers.allow` is exactly `'OPTIONS, POST'`.

## Relationships
- `@tests/http` provides `api()`, the helper used to issue the request. This is the neighbor `tests/support/http.ts`, which is presumably what the alias resolves to.
- `@tests/setup-test-db` provides `setupTestDb()`. This is the neighbor `tests/support/setup-test-db.ts`, again presumably via the alias.
- `tests/support/api.ts` is not imported directly by this file.

## Notes
- The `Allow` value is an exact string match, so both the method set and its order (`OPTIONS, POST`) are asserted.
- If `/notifications/{id}` leaked in, `Allow` would contain extra methods. The test is meant to catch that.
