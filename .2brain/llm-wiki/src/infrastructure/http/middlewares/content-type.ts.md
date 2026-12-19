---
source: src/infrastructure/http/middlewares/content-type.ts
source_sha256: c051029ae457ed7d7d0e1da8a4baea7ec14922a905f779f6b9a3fe9f97d48376
context_sha256: ed6135e3c62fe7466bf106ac9a42d4b08d256dcde9b57c16db46c60aea796a99
generated_at: 2026-12-19T11:00:40.943303+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/content-type.ts

## Purpose
Implements the 415 guard: a write request whose body is in a media type the operation does not declare is refused with `415 Unsupported Media Type`. It exists because the JSON body parser (express's `json` middleware, an external dependency) only parses the types it is told to. Any other body arrives as `{}`, and an all-optional PATCH schema would accept that as a 200 that changed nothing.

## Key elements
- `requireDeclaredContentType(operations)`: builds the express middleware from the generated operation table (`RequestContentType[]`, most specific first). It does the following:
  - It strips a trailing slash from the path and looks up the operation.
  - If the operation exists, the request carries a body, and the body type is not accepted, it responds 415.
  - On a 415 it sets `Accept` to the declared types. For `PATCH` it also sets `Accept-Patch`. A body-less operation gets neither header.
  - The error body uses `ERROR_CODES.UNSUPPORTED_MEDIA_TYPE`, the i18n message `generic.error-unsupported-media-type`, and `details: { accepted: [...] }`.
  - Otherwise it calls `next()`.
- `declaredOperation(operations, method, path)`: exported lookup that returns the first row whose method matches and whose `pattern` matches the path. It returns `undefined` for routes the table does not know. It is also used by the `OPTIONS` answer's `Accept-Patch`, so both name the same list.
- `carriesBody` (private): true for any `Transfer-Encoding` header or a `Content-Length` above 0.
- `acceptsBody` (private): returns `false` for any body on an operation that declares no types. Otherwise it uses `request.is(types) !== false`.

## Relationships
- `src/infrastructure/http/response.ts`: `rejectResponse` writes the 415 error response.
- `src/infrastructure/i18n/index.ts`: `t()` supplies the localized error message.
- `src/infrastructure/i18n/context.ts`: a listed neighbor, but this file does not use it directly.
- `src/app/security.ts`: a graph neighbor. The file content shows no direct interaction, so the wiring presumably happens there.
- `src/infrastructure/http/middlewares/method-not-allowed.ts`: a sibling middleware. This file does not reference it.
- `tests/unit/infrastructure/http/middlewares/content-type.test.ts`: the unit tests for this middleware.
- It also depends on `ERROR_CODES` from `@api/error-codes` and on the `RequestContentType` type from `@api/request-content-types`.

## Notes
- The table order matters. The generator puts static segments before `{param}` segments, so `/notes/search` is never read as `/notes/{id}`, and `declaredOperation` takes the first match.
- Only requests that carry a body are judged:
  - An action POST with no body passes. A missing required body is left to the schema, which answers 422.
  - `Content-Length: 0` does not count as a body. type-is's own check would count it and 415 every such action POST.
- An empty `types` list is decided in `acceptsBody` rather than by `request.is([])`. For an empty list, `request.is` would return the request's own type instead of `false`.
- A route not in the table is passed through untouched.
