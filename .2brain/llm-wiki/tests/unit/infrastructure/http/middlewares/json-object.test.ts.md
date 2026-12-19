---
source: tests/unit/infrastructure/http/middlewares/json-object.test.ts
source_sha256: f56d122dfe7fb054d968b4ad17f08c71e47c0559f4477cc8649972b5d20c5b85
context_sha256: 9e50b659f764e4c62a5226d5095c0e1f0059b426f17ae474a2df68026cad07b3
<<<<<<< HEAD
generated_at: 2026-12-14T16:21:29.168420+00:00
=======
generated_at: 2026-12-19T06:35:44.468374+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/json-object.test.ts

## Purpose
<<<<<<< HEAD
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
=======
Unit tests for `requireJsonObjectBody`, the JSON shape guard middleware. The tests pin down its contract: a parsed JSON body that is not an object is refused with a 422, and every other request passes through to `next`.

## Key elements
- `run(body, contentType)`: local helper. It builds a stub `Response` (with `status`, `json` and the header methods as `jest.fn()`) and a stub `Request` with the given `body` and an `is` mock that returns `contentType`. It calls `requireJsonObjectBody` and returns the `status` and `next` mocks.
- `requireJsonObjectBody` test suite, with these cases:
  - Table test (`it.each`): `5`, `'x'`, `true`, `null`, `[]` and `[{ a: 1 }]` under `application/json` are refused. `status` is called with `422` and `next` is not called.
  - Objects pass through, including `{}` and `{ a: [1] }` sent as `application/merge-patch+json`. `next` is called once.
  - A request with no parsed body (`undefined`, content type `false`) passes through.
  - A non-JSON request (`'plain text'` body, content type `false`) passes through. This case is named "judges only a JSON body".

## Relationships
- Tests `requireJsonObjectBody` from `src/infrastructure/http/middlewares/json-object.ts` (imported through the `@infrastructure` alias).
- Uses `asStub` from `tests/support/stub.ts` (imported as `@tests/stub`) to cast partial objects to Express `Request` and `Response` types.

## Notes
- The request's `is()` mock stands in for content-type detection. Returning `false` models a request that is not JSON, and a string models a matching JSON type.
- Arrays count as non-objects. This holds even for an array that contains objects.
- `null` is refused, but `undefined` is not. This applies when the content type is not JSON.
- The tests only assert on `status(422)` and `next`. They never check the JSON payload sent through `json`.
>>>>>>> core
