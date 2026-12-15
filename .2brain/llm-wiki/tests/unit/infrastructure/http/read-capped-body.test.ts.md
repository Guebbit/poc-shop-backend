---
source: tests/unit/infrastructure/http/read-capped-body.test.ts
source_sha256: 8fb8cefb88138dc71efd982d2cd899124dd90bbe552f964cbcf8af1c8c71c4d6
context_sha256: ad9f20c2f1486b23ea77419245ef6eb7502edada42ce74bc9d053220d8e95ab0
generated_at: 2026-12-14T16:24:34.254621+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/read-capped-body.test.ts

## Purpose
Unit tests for `readCappedText` and `readCappedJson`, which read an HTTP response body up to a byte cap. They check that bodies within the cap come back whole, that bodies over the cap are refused and their stream is canceled instead of drained, and that a body that isn't valid JSON raises an error instead of reading as empty.

## Key elements
- `chunked(...chunks)`: test helper that builds a `Response` whose `ReadableStream` body enqueues each string as a UTF-8 chunk, then closes.
- `describe('readCappedText')`:
  - Joins a body split across several chunks.
  - Accepts a body of exactly the cap.
  - Rejects a body one byte over with `/longer than N bytes/`.
  - Cancels the stream once the cap is crossed across chunks. A `pull`-based stream counts reads, and `pulled` must stay under 10 where an unbounded read would draw about 51.
  - Counts bytes rather than characters: `'日本語'` is 9 bytes, so cap 8 rejects and cap 9 passes.
  - Returns `''` for a bodiless response (`new Response(null, { status: 204 })`).
- `describe('readCappedJson')`:
  - Parses a body under the cap, including one split across chunks.
  - Rejects with `/longer than/` when the body is over the cap.
  - Rejects with `SyntaxError` for non-JSON input (`'<html>'`).

## Relationships
- Imports `readCappedJson` and `readCappedText` from `@infrastructure/http/read-capped-body` (`src/infrastructure/http/read-capped-body.ts`), the only module under test. All behavior asserted here is defined there.

## Notes
- The early-cancel test asserts `pulled < 10` rather than an exact count, so it tolerates some stream read-ahead.
- Test names state that `readCappedJson` refuses an oversize body "before parsing it", and the test uses a cap smaller than the valid JSON body.
- The tests use global `describe`, `it` and `expect` with no imports.
