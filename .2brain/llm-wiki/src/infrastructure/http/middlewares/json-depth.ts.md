---
source: src/infrastructure/http/middlewares/json-depth.ts
source_sha256: a964e1eb42315566426a1c2aa72365f33268462de2144753d53138657e44d852
context_sha256: a9ef1d38c252f1212d1414c042811fe20f202931f1883b129ae148128db2ae40
generated_at: 2026-12-14T11:02:39.958690+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/json-depth.ts

## Purpose
Express middleware that rejects JSON request bodies nested deeper than `MAX_JSON_DEPTH` (32) with a 400. The body parser only caps bytes, so a small body of `[[[…]]]` can be tens of thousands of levels deep and parse fine, then make a later recursive walk (idempotency fingerprint, cache key, Zod schema) throw `RangeError` and return a repeatable 500. Placing the guard right after the parser closes this for every route behind it.

## Key elements
- `MAX_JSON_DEPTH`: the deepest nesting allowed (32). The root container counts as depth 1.
- `JSON_BODY_TYPES`: `['application/json', 'application/merge-patch+json']`. These are the media types the body parser handles, and the guard only inspects these.
- `exceedsDepth(root, limit)`: returns whether a parsed JSON value nests objects or arrays deeper than `limit`. It is iterative, using an explicit stack of `{ value, depth }`, because a recursive check would hit the same `RangeError` it is meant to prevent. Primitives and `null` are skipped.
- `limitJsonDepth(request, response, next)`: the middleware. If `request.is(JSON_BODY_TYPES)` matches and the body is too deep, it responds with `rejectResponse(response, 400, …)`. Otherwise it calls `next()`.

## Relationships
- `src/app/security.ts` mounts the JSON body parser with `JSON_BODY_TYPES`, so the parser and this guard share one media-type list.
- `src/infrastructure/http/response.ts` supplies `rejectResponse`, which builds the 400 error response.
- `src/infrastructure/i18n/index.ts` supplies `t`, used for the bad-request error message. `src/infrastructure/i18n/context.ts` is a graph neighbor, but this file does not use it directly.
- `docs/understand/defences/denial-of-service.md` describes the threat ("expensive work from a cheap request"), and the file's `@see` points to it.
- `json-object.ts` is a sibling middleware in the same directory. This file does not import it.
- `tests/unit/infrastructure/http/middlewares/json-depth.test.ts` holds the unit tests.

## Notes
- The error body uses the `BAD_REQUEST` error code (imported from `@api/error-codes`) and `details: { reason: 'body-too-deep', maxDepth: 32 }`.
- The scope is JSON only. The module comment says urlencoded bodies are bounded by `qs`'s own depth limit and multipart field names by multer's.
- `request.is` returns false when there is no body or the media type differs, so those requests skip the walk.
- `application/merge-patch+json` (RFC 7396) is included because PATCH requests may use it.
- The guard must run after the body parser, since it reads the already-parsed `request.body`.
