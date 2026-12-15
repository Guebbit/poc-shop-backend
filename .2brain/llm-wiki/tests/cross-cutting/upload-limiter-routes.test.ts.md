---
source: tests/cross-cutting/upload-limiter-routes.test.ts
source_sha256: cffbf6f0ea5186148c4cf1801ca88abfed3cedd4a414d237569fba6c2590c81d
context_sha256: 65266b83fc7a7ad654d351b80911830ccf1e83cd72aee0a1d9ce41d5c6f72d3a
generated_at: 2026-12-14T15:31:08.797338+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/upload-limiter-routes.test.ts

## Purpose
An app-wide guard test: every route that reads an upload (guard `upload.image`) must mount the shared `uploads` rate-limiter before it. The limiter has to run before multer buffers the body, otherwise a refused client has already cost the disk and image-pipeline work the budget is meant to ration. It sweeps the mounted route table, so any new upload route is covered as soon as its module is enabled. The file's comment says a sweep is used instead of per-module checks because the limiter is a route argument (a wiring line Stryker cannot mutate), and per-module copies would reseed with every copy of the template.

## Key elements
- `uploadRoutes()` — walks `ROUTED_MODULES`, calls `effectiveRouteTable(router)` for each router, and pairs each route's key (`${moduleName} ${METHOD} ${path}`) with its ordered guards from `guardsOn`. It keeps only routes whose guards include `upload.image`.
- Sanity test `finds upload routes to check` — asserts `uploadRoutes()` is non-empty, so the sweep can't pass vacuously if the walker stops seeing uploads.
- Parameterised test (`it.each(uploadRoutes())`) — for each upload route, asserts `uploads` is among the guards and that its index is lower than `upload.image`'s.
- `jest.mock` calls for the `cache`, `route-flag`, `upload` and `rate-limit` middleware modules under `@infrastructure/http/middlewares/`. Each delegates to a mock factory from `@tests/routes`: `cacheMock`, `routeFlagMock`, `storageMock` and `securityMock`.

## Relationships
- `tests/support/routes.ts` (`@tests/routes`) — provides `effectiveRouteTable` and `guardsOn`, plus the four mock factories that replace the middleware modules.
- `tests/support/routed-modules.ts` (`@tests/routed-modules`) — provides `ROUTED_MODULES`, the map of module name to router that the sweep iterates.

## Notes
- The test names reported by `it.each` are the route keys, so a failure identifies the module, HTTP method and path.
- Because the mocks are applied by `jest.mock`, the guard names it reads (`uploads`, `upload.image`) come from the mocked middleware, not the real ones.
- The test only checks ordering relative to `upload.image`. It doesn't check that the limiter is configured with a particular budget.
