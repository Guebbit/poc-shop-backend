---
source: tests/contract/request-sources.test.ts
source_sha256: 4c5518102d8df235b7324ab699d90fd4102ee9f2e8010f87088fcf2333da39db
context_sha256: c8a1e3ea1450a266bf2ceb9999eb99fec4d7eeef960a0ef662810be6ed8263a1
generated_at: 2026-12-14T15:19:45.438194+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/request-sources.test.ts

## Purpose
A contract test that checks every controller reads only the request sources (params, query, body) that its operation's OpenAPI spec allows. It automates a comparison that was previously done by hand. Declared sources must be a subset of what the spec allows. The reverse is not asserted, because `readInput` merges every key it finds. The test does not boot a server. It recovers the route-to-controller mapping by scanning source files with regexes.

## Key elements
- `MountedRoute` – interface for a mounted route. It holds the verb, `expressPath`, `specPath` (OpenAPI `{id}` spelling), and an optional `controller` and `controllerFile`. Inline handlers (`GET /`, `GET /observability/events`, `GET /observability/metrics`) have no controller. They count as mounted but are skipped by the sources check.
- `read(relative)` – reads a repo file as text relative to `REPO_ROOT`.
- `readMountPrefixes()` – maps each router file to its mount prefix:
  - It parses `src/modules.ts` for enabled modules only, using the `enabledModules` array and the module imports.
  - It reads each `module.ts` for `basePath` and router bindings.
  - It reads `src/app/routes.ts` for the system router.
- `readControllerImports(source, routeFile)` – maps controller bindings imported from `./controllers/...` to their files.
- `readMountedRoutes()` – scans `router.<verb>('path', ...)` calls and builds the `MountedRoute[]`. The controller is the last imported identifier in the argument list. Middleware calls such as `routeFlag('hardDelete')` never match.
- `readSurfaceSources()` / `SURFACE_SOURCES` – statically parses the `SURFACE_SOURCES` table from `src/infrastructure/http/request.ts` instead of importing it, so express, mongoose and i18next are not loaded. The source comments say an `expect` guards against an empty parse, so the check cannot pass vacuously.
- `SHARED_DECLARATION_FILES` – maps shared-factory markers (`createDeleteController(`, `statsHandler(`) to the files that hold their real declarations.
- `readDeclaredSources(controllerFile, seen)` – returns the set of sources a controller declares:
  - It matches `surface: '<name>'` literals.
  - It counts `requireId(...)` calls without an explicit `surface:` as `path`.
  - It follows shared factories, with a `seen` guard against cycles.
- `SpecParameter` – a deliberately narrow type for the slice of OpenAPI the test reads. The excerpt shown cuts off after its `in` field.

## Relationships
- `src/infrastructure/http/request.ts`: imports the `RequestInputSource` type from it. It also reads the file as text to extract `SURFACE_SOURCES`.
- `tests/support/paths.ts`: supplies `REPO_ROOT`, imported as `@tests/paths`.
- `scripts/contracts/asyncapi-bundles.ts` and `tests/unit/scripts/mutation/ci/waves.test.ts`: no interaction is visible in the shown part of the file.
- The `yaml` package is imported to parse the OpenAPI spec.

## Notes
- Everything depends on regexes matching the source's literal spelling, for example `surface: 'delete'`, `basePath: '...', routes: binding`, and `app.use('...', binding)`. If the code is reformatted or renamed, the scanners can silently match nothing. The file's comments say a tripwire test guards against this by asserting the scanner still finds declarations.
- Modules that exist on disk but are absent from `enabledModules` are deliberately not treated as mounted.
- Routes whose router file cannot be read are skipped.
- A `requireId` call without `surface:` defaults to `'path'`.
