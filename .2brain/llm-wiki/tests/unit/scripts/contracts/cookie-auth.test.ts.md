---
source: tests/unit/scripts/contracts/cookie-auth.test.ts
source_sha256: fdfb1c854a681604a8ee945da7b7702695a6379ef22e63c1ddc5d929bdf86244
context_sha256: d8391e6f3c28a37aca55b2a81b26ebf7ec0577192cb2d0c527c3a80971be8bda
generated_at: 2026-12-14T16:39:00.065714+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/cookie-auth.test.ts

## Purpose
Unit tests for `withCookieAuth`, the post-bundle step that edits a parsed OpenAPI document so every bearer-authenticated operation also accepts cookie auth, and so unsafe-method operations declare an origin `403` response.

## Key elements
- `DOCUMENT`: a YAML fixture with one operation per case:
  - `get` on `/things`: bearer only.
  - `post` on `/things`: bearer only.
  - `delete` on `/things`: bearer or API key, and already declares its own `403`.
  - `post` on `/public`: `security: []`.
  - `get` on `/stream`: cookie only.
- `run()`: parses the fixture with `parseOpenApi`, applies `withCookieAuth` in place, and returns the edited document.
- Test cases under `describe('withCookieAuth')`:
  - `{ cookieAuth: [] }` is appended as one more alternative beside the bearer.
  - Existing alternatives are all kept (bearer, API key, then cookie).
  - A `403` response is added on the unsafe method (`post`) and not on the safe one (`get`).
  - A `403` the operation declared itself (`delete`) is never overwritten.
  - A public operation (`security: []`, no `403` added) and a cookie-only operation are left unchanged.

## Relationships
- `scripts/contracts/cookie-auth.ts`: provides `withCookieAuth`, the unit under test.
- `scripts/contracts/openapi-document.ts`: provides `parseOpenApi`, used to turn the YAML fixture into the document object that `withCookieAuth` mutates.

## Notes
- `withCookieAuth` is called for its side effect on the document, not its return value. The tests read the same object back.
- Each test calls `run()` and re-parses the fixture, so cases don't share mutated state.
