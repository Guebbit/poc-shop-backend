---
source: tests/unit/infrastructure/http/middlewares/json-depth.test.ts
source_sha256: bb0c0e58b5d5951b22ea3fe6428bc919b52f6bcd79619bf35b42604fe5fdf580
context_sha256: 9a39067f4e21d8877164b97cd8c08d01e0a1f7e98298be731990b0b4096f230a
generated_at: 2026-12-14T16:21:23.962254+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/json-depth.test.ts

## Purpose
Unit tests for the JSON depth guard middleware. They verify what counts as "too deep", that the depth check cannot overflow the stack on pathologically nested input, and that only JSON bodies are judged.

## Key elements
- `nestedArrays(levels)`: helper that builds `levels` nested arrays around a leaf via `JSON.parse` (`[[[1]]]` is depth 3).
- `run(body, contentType)`: helper that invokes `limitJsonDepth` with stubbed `Request` and `Response` objects. `is` returns the given content type, and `status`, `json` and `next` are `jest.fn()` mocks. It returns `{ status, json, next }`.
- `describe('exceedsDepth')`:
  - A body nested exactly `MAX_JSON_DEPTH` levels is allowed. One level more is refused.
  - Objects and arrays are counted together, in an alternating nest.
  - Leaves do not add depth, and depth in a late sibling is still found.
  - A body 50,000 levels deep returns `true` without throwing. The comment says a recursive walk would throw `RangeError`, which is why the implementation is iterative.
  - Bare scalars, `null` and empty containers count as shallow.
- `describe('limitJsonDepth')`:
  - An over-deep JSON body gets status 400. The response has a single error with code `BAD_REQUEST` and `details: { reason: 'body-too-deep', maxDepth: MAX_JSON_DEPTH }`. `next` is not called.
  - A body within the limit calls `next()` with no arguments and does not set a status.
  - A non-JSON request (`is` returns `false`) is passed through even when the body is deeply nested.

## Relationships
- Imports `MAX_JSON_DEPTH`, `exceedsDepth` and `limitJsonDepth` from `src/infrastructure/http/middlewares/json-depth.ts`, which is the unit under test.
- Uses `asStub` from `tests/support/stub.ts` (imported as `@tests/stub`) to cast partial objects to Express `Request` and `Response` types.

## Notes
- The mocked `Response` also stubs `setHeader`, `getHeader` and `removeHeader`. The middleware or an error-response helper it uses may touch these, but that is not visible from this file.
- `status` uses `mockReturnThis()` so that `.status(...).json(...)` chaining works.
