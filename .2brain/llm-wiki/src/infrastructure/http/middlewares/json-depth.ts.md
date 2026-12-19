---
source: src/infrastructure/http/middlewares/json-depth.ts
source_sha256: a964e1eb42315566426a1c2aa72365f33268462de2144753d53138657e44d852
context_sha256: 5eb5e99247874f9b776970e100338c4c4e2ff2313bcef0a6f06e363f42147cd7
generated_at: 2026-12-19T11:01:14.754462+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/json-depth.ts

## Purpose
Express middleware that rejects JSON request bodies nested deeper than `MAX_JSON_DEPTH` (32) with a 400. The body parser only caps bytes, so a small body like `[[[…]]]` can be tens of thousands of levels deep. The first recursive walker to touch it (idempotency fingerprint, cache key, Zod schema) would throw `RangeError` and return a repeatable 500. Mounting this guard right after the parser protects every walker behind it.

## Key elements
- `MAX_JSON_DEPTH` (32): the deepest nesting a body may have. The root container counts as depth 1.
- `JSON_BODY_TYPES`: `['application/json', 'application/merge-patch+json']`. These are the media types the JSON parser handles, and the guard only checks these.
- `exceedsDepth(root, limit)`: returns whether a parsed JSON value nests objects or arrays deeper than `limit`. It is iterative, using an explicit stack of `{ value, depth }` entries, so the check can't overflow the call stack itself. Primitives and `null` are skipped.
- `limitJsonDepth(request, response, next)`: the middleware. If `request.is(JSON_BODY_TYPES)` is truthy and the body exceeds the limit, it responds with 400 through `rejectResponse`. The error has code `BAD_REQUEST` (from `ERROR_CODES`), a localized message from `t('generic.error-bad-request')`, and `details: { reason: 'body-too-deep', maxDepth }`. Otherwise it calls `next()`.

## Relationships
- `src/app/security.ts`: mounts the JSON parser with the same `JSON_BODY_TYPES` list, per the doc comment. The middleware is meant to run right after that parser.
- `src/infrastructure/http/response.ts`: provides `rejectResponse`, which builds the 400 error response.
- `src/infrastructure/i18n/index.ts`: provides `t`, which supplies the localized error message.
- `src/infrastructure/i18n/context.ts`: related to the i18n layer through the graph, but not imported directly by this file.
- `src/infrastructure/http/middlewares/json-object.ts`: a sibling middleware. This file doesn't import it.
- `tests/unit/infrastructure/http/middlewares/json-depth.test.ts`: unit tests for this module.

## Notes
- The guard is JSON-only. urlencoded bodies are bounded by `qs`'s depth limit, and multipart field names by multer's.
- `request.is` returns false when there is no body or the media type differs, so those requests skip the walk and go straight to `next()`.
- The check must stay iterative. A recursive version would throw the same `RangeError` it exists to prevent.
- Arrays are traversed directly and objects via `Object.values`. Any container found at a depth greater than `limit` triggers rejection.
- Design rationale is in `docs/understand/defences/denial-of-service.md#expensive-work-from-a-cheap-request`.
