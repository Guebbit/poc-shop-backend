---
source: tests/unit/infrastructure/http/request.test.ts
source_sha256: 212a537a588c53e8d969964a1e2c30656582bf17ea4a5a7c3d9309bdd5b2de57
context_sha256: 0783572daf853aadfd99ef553ef47520ea9989a2cf7e957856537aae9513e6c8
generated_at: 2026-12-14T16:24:50.062142+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/request.test.ts

## Purpose
Unit tests for `readInput` and related request helpers in `@infrastructure/http/request`. `readInput` is used by every controller, but the integration and contract suites never test it directly. These tests pin each rule it encodes: source precedence, dropping undefined keys, multipart-only decoding, no defaulting of pagination, and handling of requests with no body. The no-body case matters because Express 5 leaves `request.body` `undefined` where Express 4 defaulted it to `{}`.

## Key elements
- `makeRequest(overrides)` builds a stub Express `Request` (via `asStub<Request>`) with `params`, `body`, `query` and a fake `is()`. `is()` returns the matched type, `false` on a mismatch, or `null` when no `contentType` is given, which models a request with no body.
- `OBJECT_ID`, `JSON_TYPE` and `FORM_TYPE` are shared constants: a valid 24-hex ObjectId and the two content types.
- `describe('readInput')` is split into groups:
  - **precedence**: an `it.each` table shows which source wins per surface (`search` → body, `write`/`delete`/`path` → params). Other cases cover fallback to a lower-precedence source, keeping keys that only one source carries, and a surface ignoring sources it does not read (`path` sees only params). Further cases cover dropping explicitly-`undefined` keys, a request with no body, and absent pagination staying `undefined`.
  - **ids**: the `ids` option picks the first declared source that carries a value. An empty value falls through to a better one but is kept if nothing better exists. A repeated key stays an array so the id check can reject it (422). A missing key is absent from the result.
  - **transport decoding**: for multipart, the `booleans`, `stringArrays` and `numbers` options decode string values. The tests cover `'false'` → `false`, a single string → `['tools']`, `'101.5'` → `101.5` and `'0'` → `0`. An unparseable number stays the string, and a blank number stays `''` rather than becoming `0`. A JSON number string is left untouched so the validator still sees the type violation.
- The imports also bring in `callerContextOf`, `parseFormBoolean` and `parseFormCsvList` from the request module, `callerInScope` from the kernel, and `asCustomer` from the test support. The visible portion of the file does not show how these are used.

## Relationships
- `src/infrastructure/http/request.ts` is the module under test. It provides `readInput`, `callerContextOf`, `parseFormBoolean` and `parseFormCsvList`.
- `tests/support/stub.ts` supplies `asStub`, which `makeRequest` uses to build the fake Express request.
- `tests/support/callers.ts` supplies `asCustomer`.
- `src/kernel/permissions.ts` supplies `callerInScope`.

## Notes
- Multipart decoding is conditional on content type. JSON bodies are never coerced, because that would hide the type errors the validator needs to see.
- Numbers that cannot be parsed are not turned into `NaN`, and `''` is not turned into `0`. This lets the downstream validator reject the caller's real input, and a free product (price `0`) remains a legal value.
- Keys with an `undefined` value are dropped because Mongoose would treat them as `field: undefined` filter clauses.
- Pagination defaults and bounds are not applied by `readInput`. The comments say `normalizePagination` in `@infrastructure/persistence/search` owns them.
- Mixed import styles are used (`@tests/stub`, a relative `../../../support/callers`, and `@kernel`/`@infrastructure` aliases).
