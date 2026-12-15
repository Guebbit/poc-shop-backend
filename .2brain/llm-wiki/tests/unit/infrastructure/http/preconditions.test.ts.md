---
source: tests/unit/infrastructure/http/preconditions.test.ts
source_sha256: ca778950e023dc59212a833bbfb07a5827deb4872d133c1f6ee27244ec7f3ef9
context_sha256: 1dde449e4675e087fd667591032233a67982ac0605a71fdfb896c25dc29ccf0c
generated_at: 2026-12-14T16:24:28.829046+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/preconditions.test.ts

## Purpose
Unit tests for `@infrastructure/http/preconditions`, which reads the `If-Match` request header and stamps or strips `ETag` on responses. The tests pin the rule that an unparseable `If-Match` can never match (it is refused, not ignored), and cover which responses keep or lose their validators.

## Key elements
- **`requestWith(ifMatch?)`**: builds a stub `Request` whose `get('If-Match')` returns the given value.
- **`makeResponse(headers)`**: builds a stub `Response` with recorded `setHeader` and `json` mocks.
- **`headOf(method)`**: builds a stub `Response` with mocked `writeHead`, `removeHeader`, `setHeader` and `json`, plus a matching stub `Request`.
- **`describe('preconditionOf')`**:
  - No header gives `undefined`, so the write stays unconditional.
  - A single tag, or a comma list with trimming and the `W/` weak prefix kept, gives `{ id, etags: [...] }`.
  - `*` gives `etags: 'any'`.
  - Malformed values give `etags: []`. Examples are `123`, `"1`, `"1" "2"`, `"1",`, `W/1`, `*, "1"` and the empty string.
- **`describe('setEtag')`**:
  - Wraps the response's `json` method and sets `ETag` as `"<editRevision>.<16-char digest>"` only when `json` runs, and before the original `json` is called.
  - The digest changes with the body while the edit part stays the same.
  - `If-None-Match` is left in the request headers for Express to evaluate.
  - A row with no `editRevision` leaves `json` unwrapped and sends no header.
- **`describe('answerAsResource')`**:
  - On a write method (POST in the tests) it stamps the real ETag and sets `Content-Location`.
  - On GET and HEAD it sets no `Content-Location`.
  - A versionless row gets neither header.
- **`describe('dropUnownedValidators')`**: a middleware that wraps `writeHead`.
  - PUT: removes both `ETag` and `Last-Modified`, even if `keepEtag` was called or the API set the tag.
  - POST, PATCH and DELETE: remove only Express's own `ETag`. A tag from `setEtag` or `keepEtag` is kept.
  - GET and HEAD: `writeHead` is left untouched.
  - It always calls `next()` with no arguments.

## Relationships
- Tests `preconditionOf`, `setEtag`, `answerAsResource`, `keepEtag` and `dropUnownedValidators` from `src/infrastructure/http/preconditions.ts`.
- Uses `asStub` from `tests/support/stub.ts` (imported as `@tests/stub`) to build partial Express `Request` and `Response` objects.

## Notes
- The tests use only hand-built stubs and Jest mocks, with no real Express app.
- The ETag format is asserted with the regex `/^"12\.[\w-]{16}"$/`. The digest is checked only for length and character set, not for an exact value.
