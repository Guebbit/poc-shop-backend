---
source: tests/unit/infrastructure/http/middlewares/method-not-allowed.test.ts
source_sha256: f9b5016d1e43f7f9417ac1ae15eb458d27ad68a00f27422e67fe775be6312027
context_sha256: 1efba343c8057d976ade959013bf9c7b130e9a1ab26f39e4e306396a12a4dd9f
generated_at: 2026-12-14T16:21:47.655954+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/method-not-allowed.test.ts

## Purpose
Unit tests for the `methodNotAllowed` Express middleware (the 405 guard). The tests drive it with real Express request objects against a small in-file route table, checking when it answers 405 with an `Allow` header and when it passes the request on.

## Key elements
- `TABLE`: a `readonly OperationRoute[]` fixture covering:
  - a static-vs-param pair (`/things/search` vs `/things/{id}`)
  - a nested literal-vs-param pair (`/things/{id}/items/sync` vs `/things/{id}/items/{id}`)
  - a path of a module the build does not serve (`/ghosts`)
  - a system route with `module: null` (`/ping`)
- `Outcome`: records the guard's `status`, the `Allow` header, and whether the request `passed` to `next`.
- `run(method, path, shadowedOnly = false)`: builds a request from `Object.create(express.request)`, using `Object.defineProperties` to set `method` and `path`. It builds a stub response that captures `Allow` and the status code. It then invokes `methodNotAllowed(TABLE, new Set(['things']), shadowedOnly)` and returns the `Outcome`.
- `describe('methodNotAllowed')` cases cover:
  - 405 with a sorted `Allow` list, with `HEAD` added beside `GET` and `OPTIONS` always present.
  - Declared methods and `HEAD` pass through.
  - `OPTIONS` always passes, because the CORS layer answers it.
  - Unknown paths and paths of unserved modules pass through to the 404.
  - System routes (no module) are judged.
  - A trailing slash is treated as the same path.
  - `Allow` is the union of every template a path matches. For example, `PATCH /things/search` passes via `/things/{id}`, and `GET /things/search` gets 405 with `DELETE, OPTIONS, PATCH, POST, PUT`.
- Nested `describe('before the routers (literal paths only)')` runs with `shadowedOnly = true`:
  - A literal path is judged by its own methods only, ignoring the templated path it also matches.
  - Templated paths, and templated siblings of literal ones, are left to the routers and pass.

## Relationships
- Tests `methodNotAllowed` from `src/infrastructure/http/middlewares/method-not-allowed.ts`. The route table type `OperationRoute` comes from `@api/operation-routes`.
- Uses `asStub` from `tests/support/stub.ts` (imported as `@tests/stub`) to build the partial `Response` stub.

## Notes
- `path` is a getter on Express's request prototype, so the test redefines it on the instance instead of assigning it.
- The stub response also provides no-op `getHeader` and `removeHeader` and a chainable `json`, which the guard may call.
- The test builds the guard as `methodNotAllowed(table, servedModules, shadowedOnly)`. Here the served-modules set contains only `things`, which is why `/ghosts` falls through.
