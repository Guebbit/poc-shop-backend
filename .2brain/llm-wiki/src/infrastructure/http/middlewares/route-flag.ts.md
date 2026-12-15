---
source: src/infrastructure/http/middlewares/route-flag.ts
source_sha256: 59d284374340e9a7e87266aad31d42152bb713c8dd4c12780964707645d3ea84
context_sha256: 6eed5dc0474c88c69f7f54a398931993d177b953b53920f850ed9aa8a1b54d7d
generated_at: 2026-12-14T11:03:51.998797+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/route-flag.ts

## Purpose
Provides a small Express middleware factory that turns a route-level detail in the URL (for example a `/hard` suffix) into a route param. `readInput` can then read that param like any other, so two spellings of one operation (`DELETE /notes/:id/hard` and `DELETE /notes/:id?hardDelete=true`) don't need separate controller entry points.

## Key elements
- `routeFlag(field, value = 'true')`: returns an Express `RequestHandler`. When the request runs, it sets `request.params[field] = value` and calls `next()`. `value` defaults to the string `'true'`.

## Relationships
- `src/modules/orders/routes.ts`, `src/modules/products/routes.ts` and `src/modules/users/routes.ts` are the neighbors that use it. They would attach `routeFlag(...)` to a path-suffix route so the flag reaches the controller as a param.
- `tests/unit/infrastructure/http/middlewares/route-flag.test.ts` is the unit test for this middleware.
- The file's docs name `readInput` as the consumer of the param. `readInput` is not in the neighbor list, and its code is not shown here.

## Notes
- It writes to `request.params`, not `request.query`. Express 5 exposes `query` through a getter that isn't writable. The path segment is also genuinely a route param.
- The value is always a string, since it comes from the default `'true'` or whatever string the caller passes.
- Because the middleware only sets the param, it must run before the handler that reads it.
