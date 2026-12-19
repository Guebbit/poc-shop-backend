---
source: tests/unit/infrastructure/http/middlewares/json-object.test.ts
source_sha256: f56d122dfe7fb054d968b4ad17f08c71e47c0559f4477cc8649972b5d20c5b85
context_sha256: 9e50b659f764e4c62a5226d5095c0e1f0059b426f17ae474a2df68026cad07b3
generated_at: 2026-12-19T12:45:01.741007+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/json-object.test.ts

## Purpose
Unit tests for the `requireJsonObjectBody` Express middleware, the JSON shape guard. They check that a parsed JSON body which is not an object is refused with a 422, and that everything else is passed on to `next`.

## Key elements
- `run(body, contentType)`: local helper. It builds a stubbed `Request` and `Response` and calls `requireJsonObjectBody`. The request's `body` is the given value, and `is` is a `jest.fn` that returns `contentType`. The response stubs `status` (chainable via `mockReturnThis`), `json`, `setHeader`, `getHeader`, `hasHeader` and `removeHeader`. It returns `{ status, next }` for assertions.
- `describe('requireJsonObjectBody')` has four cases:
  - **Refusal** (`it.each`): the bodies `5`, `'x'`, `true`, `null`, `[]` and `[{ a: 1 }]`, sent as `application/json`. `status` must be called with `422` and `next` must not be called.
  - **Objects pass**: `{}` (empty) with `application/json`, and `{ a: [1] }` with `application/merge-patch+json`. `next` is called once each.
  - **No parsed body**: `undefined` body with `is` returning `false`. `next` is called once.
  - **Only JSON is judged**: the string `'plain text'` with `is` returning `false`. `next` is called once.

## Relationships
- Tests `requireJsonObjectBody` from `src/infrastructure/http/middlewares/json-object.ts` (imported through the `@infrastructure` alias).
- Uses `asStub` from `tests/support/stub.ts` (imported as `@tests/stub`) to cast partial mocks to `Request` and `Response`.

## Notes
- The test controls whether the body counts as JSON only through the stubbed `req.is(...)` return value (a content-type string or `false`). A non-object body with `false` is therefore treated as not JSON and let through.
- Arrays are treated as non-objects, including arrays that contain objects.
- The tests assert only on `status(422)` and `next`. They don't check the `json` payload of the refusal.
