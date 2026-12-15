---
source: tests/unit/infrastructure/http/middlewares/json-object.test.ts
source_sha256: f56d122dfe7fb054d968b4ad17f08c71e47c0559f4477cc8649972b5d20c5b85
context_sha256: 9e50b659f764e4c62a5226d5095c0e1f0059b426f17ae474a2df68026cad07b3
generated_at: 2026-12-14T16:21:29.168420+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/json-object.test.ts

## Purpose
Unit tests for the `requireJsonObjectBody` Express middleware. They verify that a parsed JSON body which is not an object is refused with a 422, while objects and requests with no parsed body pass through to `next`.

## Key elements
- `run(body, contentType)`: test helper. It builds a stubbed `Response` (`status` chainable via `mockReturnThis`, `json`, and header methods) and a stubbed `Request` with the given `body`. The request's `is` returns `contentType`. It calls `requireJsonObjectBody` and returns the `status` and `next` mocks.
- `describe('requireJsonObjectBody')` cases:
  - **Refusal:** `it.each` over `5`, `'x'`, `true`, `null`, `[]` and `[{ a: 1 }]`, all sent as `application/json`. Each expects `status(422)` and no `next` call.
  - **Objects pass:** `{}` (as `application/json`) and `{ a: [1] }` (as `application/merge-patch+json`) each call `next` once.
  - **No parsed body:** `undefined` with `is` returning `false` calls `next`.
  - **Non-JSON body:** the string `'plain text'` with `is` returning `false` calls `next`. The middleware judges only JSON bodies.

## Relationships
- Tests `requireJsonObjectBody` from `src/infrastructure/http/middlewares/json-object.ts` (imported via the `@infrastructure` alias).
- Uses `asStub` from `tests/support/stub.ts` (imported via the `@tests/stub` alias) to cast partial mocks to `Request` and `Response`.

## Notes
- Content type is simulated through the mocked `req.is`. A truthy return (any string) means the body is JSON, and `false` means it is not.
- Arrays, including non-empty ones, count as non-objects and are refused.
- `null` is refused when the content type is JSON.
- The tests only assert on `status` and `next`. The 422 response body sent through `json` is not checked.
