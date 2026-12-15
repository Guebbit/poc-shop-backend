---
source: src/infrastructure/http/middlewares/content-type.ts
generated_at: 2026-12-15T06:04:46.946316+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/content-type.ts

## Purpose
Implements the 415 guard: a write request whose body arrives in a media type the operation does not declare is refused. It exists because the JSON body parser (`express.json`, from Express) only parses the types it is told to. Any other body arrives as `{}`, and an all-optional PATCH schema accepts `{}`, which gives a 200 that changed nothing. RFC 9110 §15.5.16 names 415 as the honest answer.

## Key elements
- `requireDeclaredContentType(operations)` builds an Express `RequestHandler` from the generated operation table (`RequestContentType[]`, most specific first). It normalizes the path by stripping a trailing slash, looks up the operation, and answers 415 if the request carries a body whose type is not declared. Otherwise it calls `next()`.
- `declaredOperation(operations, method, path)` is exported. It returns the first table row whose method matches and whose `pattern` matches the path, or `undefined`. The table is ordered fewest `{param}` first, so a literal path beats a templated one (for example `/notes/search` over `/notes/{id}`).
- `carriesBody` (internal) is true for any `Transfer-Encoding` header or a `Content-Length` above 0. It exists because type-is counts `Content-Length: 0` as a body, which would 415 body-less action POSTs that send a content type.
- `acceptsBody` (internal) is `false` when the operation declares no types, so any body on a body-less operation is rejected. Otherwise it uses `request.is([...types]) !== false`.
- The 415 response sets `Accept` to the declared types. For PATCH it also sets `Accept-Patch` (RFC 9110 §12.5.1 and RFC 5789 §2.2). It then calls `rejectResponse(response, 415, ...)` with `ERROR_CODES.UNSUPPORTED_MEDIA_TYPE`, a localized message (`generic.error-unsupported-media-type`), and `details: { accepted: [...] }`.

## Relationships
- `src/infrastructure/http/response.ts`: `rejectResponse` formats and sends the 415 error body.
- `src/infrastructure/i18n/index.ts`: `t()` supplies the localized error message. `src/infrastructure/i18n/context.ts` is a graph neighbor, but this file does not reference it directly.
- `@api/error-codes` and `@api/request-content-types`: the error code, and the `RequestContentType` row type of the generated table.
- `src/app/security.ts`: a neighbor in the dependency graph. This file does not show how it is wired in.
- `src/infrastructure/http/middlewares/method-not-allowed.ts`: a sibling middleware. The only link shown here is the `OPTIONS` comment below.
- `tests/unit/infrastructure/http/middlewares/content-type.test.ts`: the unit tests for this module.

## Notes
- Only requests that carry a body are judged. A body-less action POST passes, and a missing required body is left to the schema's own 422.
- A route not in the table is left alone, and `next()` is called.
- `request.is([])` would return the request's own type instead of `false`, so the empty-types case is decided in `acceptsBody`, not by type-is.
- The `declaredOperation` doc comment says it is shared with the `OPTIONS` answer's `Accept-Patch`, so that header and the 415 name the same list. That `OPTIONS` code is not in this file.
