---
source: src/infrastructure/http/middlewares/method-not-allowed.ts
source_sha256: 58de3137181f9d48f50cce8fffa81b6e2c1a1f91d070d80174ed5af24ddd452a
context_sha256: 5bcbbddb55786f97c00670f8c6a6365324711a7eebe096dc4e19c9e1c4600ef0
generated_at: 2026-12-14T11:03:00.012963+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/method-not-allowed.ts

## Purpose
Express middlewares that answer a path the API contract knows but is asked with the wrong method. They return `405` + `Allow` (RFC 9110 §15.5.6) instead of the catch-all's `404`. The file also holds the single `OPTIONS` answer, so `Allow` is computed in one place for both uses.

## Key elements
- `allowedMethods(routes, served, path, shadowedOnly)` (internal): collects the methods of every route whose module is served (or has `module === null`) and whose `pattern` matches the path. It adds `HEAD` when `GET` is present and `OPTIONS` when any method exists, and returns them sorted. With `shadowedOnly`, it counts only the templates with the fewest `{param}`, and only when a more specific template shadows another. A match with zero params always counts.
- `methodNotAllowed(routes, served, shadowedOnly = false)`: returns a `RequestHandler`.
  - It strips the trailing slash from the path.
  - It calls `next()` when nothing matches, when the method is `OPTIONS`, or when the method is allowed.
  - Otherwise it sets `Allow` and calls `rejectResponse(response, 405)`.
- `answerOptions(routes, served, contentTypes)`: returns a `RequestHandler` for `OPTIONS` requests and passes every other method on.
  - It answers from the literal (most specific) templates first, and falls back to all matches if there are none.
  - When methods are found, it sends `204` with `Allow`. It adds `Accept-Patch` when `PATCH` is allowed and the content-type table declares types for it.
  - For `OPTIONS *` or a preflight (`Access-Control-Request-Method` present) on an unknown path, it sends a bare `204`.
  - A plain `OPTIONS` on an unowned path gets the `404` problem.
  - The `204` is sent with `end()`, so there is no body and no `Content-Length`.
- `withoutTrailingSlash(path)` (internal): strips one trailing slash and leaves `/` alone.
- `patchTypes(contentTypes, path)` (internal): returns the media types of the matching PATCH row, using `declaredOperation`, or `[]`.

## Relationships
- `src/infrastructure/http/response.ts`: supplies `rejectResponse`, which produces the 405 and 404 problem responses.
- `src/infrastructure/http/middlewares/content-type.ts`: supplies `declaredOperation`. `Accept-Patch` therefore reads the same PATCH table row as the 415 guard.
- `src/app/routes.ts` and `src/app/security.ts`: the neighbor files that wire these middlewares. This file doesn't import them, and the wiring is not shown here. The module doc says `methodNotAllowed` is mounted twice, with `shadowedOnly` before the routers and without it before the 404 catch-all. It says `answerOptions` is mounted right after `cors`.
- `tests/unit/infrastructure/http/middlewares/method-not-allowed.test.ts`: unit tests for this file.
- Types `OperationRoute` (`@api/operation-routes`) and `RequestContentType` (`@api/request-content-types`) describe the generated path and body tables passed in.

## Notes
- Shadowing follows the OAS idea that a concrete path beats a templated one. For example, `DELETE /locales/apps` must not fall through to `/locales/{locale}`. The file calls the fewest-`{param}` rule its own rule.
- A path of a module that is not in `served` stays a `404`, because the module isn't there to be asked.
- `methodNotAllowed` never judges `OPTIONS`. `answerOptions` handles every `OPTIONS` before any router runs, and it relies on `cors` running with `preflightContinue: true`.
- The `Allow` header always lists `OPTIONS` (and `HEAD` alongside `GET`).
- Trailing-slash stripping is done separately in `methodNotAllowed` and in `withoutTrailingSlash`.
- The module doc links to `docs/understand/write-methods.md` for background.
