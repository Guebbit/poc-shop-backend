---
source: src/app/routes.ts
source_sha256: 38d15fbaeb5bd3ed3b14c0584f05c67e53386b9630563d4fa046292a07faab45
context_sha256: c5c6db321ce5e44f39b5444b4dc00e5f5a979d8013382bdff02b1737fb8b4018
generated_at: 2026-12-14T10:43:34.891539+00:00
model: claude-code:claude-sonnet-5-5
---

# src/app/routes.ts

## Purpose
Installs all HTTP routes on the Express app. Modules mount themselves through their manifests (`basePath` plus router), so this file iterates `enabledModules` without knowing any domain names. It also sets the default cache policy, the 405 handling, and the final 404 catch-all.

## Key elements
- `installRoutes(app: Express): void` is the only export. It registers the following, in this order:
  1. A middleware that sets `Cache-Control: no-store` on every response by default.
  2. `methodNotAllowed(OPERATION_ROUTES, servedModuleNames, true)`, which runs before the routers. It returns 405 with `Allow` for contract paths that a more specific template shadows (e.g. `/notes/search`, `/locales/apps`) when they are asked with an undeclared method.
  3. A loop over `enabledModules` that mounts each `{ basePath, routes }` from `mounts`. Modules with no `mounts` are skipped.
  4. `systemRoutes` and `configRoutes`, both mounted at `/`.
  5. A second `methodNotAllowed(OPERATION_ROUTES, servedModuleNames)` call for the remaining contract paths.
  6. A catch-all that calls `rejectResponse(response, 404)`.

## Relationships
- `src/modules.ts` supplies `enabledModules` (each with its `mounts`) and `servedModuleNames`. Only the modules this build mounts count as known paths for the 405 logic.
- `src/app/system-routes.ts` supplies the root ping router. `src/app/config-routes.ts` supplies the `GET /config` router. Both are imported explicitly.
- `src/infrastructure/http/middlewares/method-not-allowed.ts` supplies the `methodNotAllowed` middleware, which is used twice.
- `src/infrastructure/http/response.ts` supplies `rejectResponse`, which produces the 404.
- `@api/operation-routes` supplies `OPERATION_ROUTES`, the contract used for 405 detection.
- `src/app.ts` is the likely caller of `installRoutes` during app assembly, though that call is not visible in this file.
- `tests/integration/scenarios/demo-routes.test.ts` is a graph neighbor and presumably exercises these routes. `package.json` is also a neighbor. Neither interaction is visible in this file.

## Notes
- **Order matters.** The 404 catch-all lives here, not in error handling, so that it is always registered last. Any mount added after it would never be reached.
- **`no-store` is the default.** It is set here rather than in `installSecurity` because `installStatic` runs between the two, and an earlier header would strip the long cache from static images. The code uses the bare header, not the `noStore` middleware, because that middleware marks the response and `setCache` refuses a marked route. Routes that cache (`setCache`, `privateNoCache`) overwrite the header.
- **Modules without routes are skipped, not errors.** The `site` module has no router. The `access` module owns data but has no URL of its own, and its routes go through `account`, `api-keys`, or `users` depending on the tier.
