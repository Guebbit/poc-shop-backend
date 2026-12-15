---
source: tests/unit/infrastructure/http/cookies.test.ts
source_sha256: 1fd364251fb1e034afec5beb5436bcc373eac91666293c332ba277bffd68f962
context_sha256: 1e0815501e8444e91383c09256dfdebc62a86f6f44a3cb596e05c308afed854e
generated_at: 2026-12-14T16:19:45.629025+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/cookies.test.ts

## Purpose
Unit tests for `cookieOf`, the helper that reads a single named cookie from a request. They confirm it returns the cookie's value when present and `undefined` when it was never set.

## Key elements
- `describe('cookieOf')` — the only test suite, with two cases:
  - **returns the named cookie** — given `{ cookies: { jwt: 'abc', other: 'x' } }` and the name `'jwt'`, the result is `'abc'`.
  - **returns undefined for a cookie that was never set** — given `{ cookies: { other: 'x' } }` and the name `'jwt'`, the result is `undefined`.

## Relationships
- Imports `cookieOf` from `@infrastructure/http/cookies`, which resolves to `src/infrastructure/http/cookies.ts`. That module is the only code under test.

## Notes
- The tests pass plain object literals with a `cookies` map instead of a full request object. `cookieOf` therefore only needs a `cookies` property on its input.
- The tests use global `describe`/`it`/`expect`, with no explicit imports from a test framework.
- Only a missing cookie is tested. Other inputs, such as a request with no `cookies` property, are not exercised.
