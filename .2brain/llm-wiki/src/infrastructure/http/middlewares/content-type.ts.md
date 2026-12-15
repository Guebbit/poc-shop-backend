---
source: src/infrastructure/http/middlewares/content-type.ts
generated_at: 2026-12-14T11:01:42.576073+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/content-type.ts

## Purpose
The 415 guard. A write request whose body arrives in a media type the matched operation does not declare is refused with `415 Unsupported Media Type`. It exists because the JSON body parser (`express.json`, from Express) only parses the types it is told to. Any other body arrives as `{}`, and an all-optional PATCH schema would accept that `{}` and return a 200 that changed nothing.

## Key elements
- `requireDeclaredContentType(operations)` builds an Express `RequestHandler` from the generated operation table.
  - It strips a trailing slash from `request.path` (unless the path is `/`) and looks up the operation.
  - If the operation exists, the request carries a body, and the body type is not declared, it sets `Accept` and, for PATCH, `Accept-Patch`. Both are set only when the operation declares at least one type.
  - It then responds 415 through `rejectResponse`. The error code is `ERROR_CODES.UNSUPPORTED_MEDIA_TYPE`, the message is `t('generic.error-unsupported-media-type')`, and `details.accepted` lists the declared types.
  - Otherwise it calls `next()`.
- `declaredOperation(operations, method, path)` is exported. It returns the first row of the table whose method matches and whose `pattern` matches the path, or `undefined`.
- `carriesBody(request)` (private) is true for any `Transfer-Encoding` header or a non-zero `Content-Length`.
- `acceptsBody(request, types)` (private) is `false` when `types` is empty. Otherwise it returns whether `request.is(types)` (type-is) is not `false`.

## Relationships
- `src/infrastructure/http/response.ts`: `rejectResponse` builds the 415 error response.
- `src/infrastructure/i18n/index.ts`: `t` supplies the localized error message. `src/infrastructure/i18n/context.ts` is a graph neighbor, but this file does not reference it directly.
- `@api/error-codes` and `@api/request-content-types`: supply `ERROR_CODES` and the `RequestContentType` row type that the operation table is made of.
- `src/app/security.ts`: a graph neighbor, so it is presumably where the guard is wired in. This file does not show that.
- `src/infrastructure/http/middlewares/method-not-allowed.ts`: a sibling middleware. This file shows no direct interaction with it.
- `tests/unit/infrastructure/http/middlewares/content-type.test.ts`: the unit tests for this module.
- The doc comment says `declaredOperation` is shared with the `OPTIONS` answer's `Accept-Patch`, so both name the same list. That consumer is not in this file.

## Notes
- Only requests that carry a body are judged. `Content-Length: 0` does not count as a body, because type-is's own check would 415 every action POST sent with a content type and no content. A missing required body is left to the schema's own 422.
- A route the table does not know is passed through untouched.
- The operation table must be ordered most specific first, with static segments before `{param}` segments. Lookup takes the first match, so `/notes/search` is never read as `/notes/{id}`.
- An operation with an empty type list takes no body, so any body on it is rejected. This is decided in `acceptsBody` because `request.is([])` would return the request's own type instead of `false`.
- A 415 on a body-less operation sets neither `Accept` nor `Accept-Patch`, and `details.accepted` is `[]`.
