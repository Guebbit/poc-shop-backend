---
source: tests/contract/route-spec-parity.test.ts
source_sha256: e2eeb9b0b2f1064dcb4b2ccd238a34e551aeb3705ae7bca18a723084e958d9cf
<<<<<<< HEAD
context_sha256: 1b55e8841d67ad51b0fc5b0c828a727d6b30b3718b5e88da1ad22a3c72f60e2e
generated_at: 2026-12-14T15:19:52.245971+00:00
=======
context_sha256: d091266023c2259fbdc450500c5d0ba54a9766659912c51cb90061b7ee36ff79
generated_at: 2026-12-19T06:28:07.802067+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/contract/route-spec-parity.test.ts

## Purpose
<<<<<<< HEAD
A contract test that checks the routes the app actually mounts against the operations its bundled `openapi.yaml` declares, in both directions. A mounted route missing from the spec is an undocumented endpoint. A declared operation that nothing serves is a broken promise. The route table is read from live Express routers, not from source text, so routes registered through loops, helpers or renamed imports are still counted.

## Key elements
- `HTTP_METHODS` — the OpenAPI path-item keys treated as operations (`get`, `post`, `put`, `patch`, `delete`).
- `OperationKey` — the shared `METHOD /spec/{path}` string format both sides are reduced to.
- `toSpecPath` — converts Express `:id` params to OpenAPI `{id}`.
- `operationsOf(prefix, router)` — reads a router's route table through `routeTable` and prefixes each route with its mount path. A `/` route collapses to the prefix itself, or to `/` when the prefix is empty.
- `mountedOperations()` — collects operations from every `enabledModules` mount (`basePath` plus `routes`), then from `systemRouter` and `configRouter` mounted at `''`.
- `declaredOperations()` — parses `openapi.yaml` from the repo root with `yaml` and flattens `paths` into operation keys.
- `isTestLever` — identifies `/__test/*` operations so they can be excluded from both sides.
- Test cases:
  - Sanity check: both lists hold more than 100 operations, so an empty walker can't pass vacuously.
  - Every mounted operation is declared.
  - Every declared operation is mounted.
  - No operation is mounted twice.

## Relationships
- `src/modules.ts` — supplies `enabledModules`, whose `mounts` (`basePath`, `routes`) give the module routes and their mount paths.
- `src/app/system-routes.ts` and `src/app/config-routes.ts` — supply the `router` exports mounted at the root and added to the mounted set.
- `tests/support/routes.ts` — supplies `routeTable` (imported as `@tests/routes`), which extracts method and path pairs from an Express router.
- `docs/understand/defences/api-surface.md` — a documentation neighbor in the graph. The test file does not reference it.

## Notes
- It uses the `enabledModules` registry rather than a booted `app`, because Express 5's router stack keeps no mount paths, so a booted app can't say where sub-routers were mounted.
- Out of scope on purpose: `/__test/*` (the demo extension's levers) and `express.static` (no route table, no operation in the contract).
- The duplicate check matters because the second registration of a method and path is unreachable, and the contract can describe only one.
- Failure output is sorted lists of offending operation keys, and an empty list means a pass.
=======
A contract test that checks the router the app mounts against the OpenAPI contract it publishes (`openapi.yaml`), operation for operation. It catches undocumented endpoints (mounted but not in the spec) and broken promises (in the spec but not served). The route table comes from the live Express routers, not source text, so routes registered through loops, helpers or renamed imports still count.

## Key elements
- `HTTP_METHODS`: the methods (`get`, `post`, `put`, `patch`, `delete`) treated as operations in an OpenAPI path item.
- `OperationKey`: a string of the form `METHOD /spec/{path}`. Both sides are reduced to this form for comparison.
- `toSpecPath`: converts Express `:id` params to OpenAPI `{id}`.
- `operationsOf(prefix, router)`: reads a router's routes with `routeTable` and prefixes them with the mount path. A route at `/` collapses to the prefix, or to `/` if the prefix is empty.
- `mountedOperations()`: gathers operations from every enabled module's `mounts` (each `basePath` plus `routes`), then from the system router and the config router, both mounted at `''`.
- `declaredOperations()`: parses `openapi.yaml` from the repo root and lists each path's operations, filtered to `HTTP_METHODS` and uppercased.
- `isTestLever`: identifies `/__test/` operations. These are filtered from both sides.
- Test suite `mounted routes and the published contract`:
  - Both lists must each hold more than 100 operations, so a broken walker can't pass vacuously.
  - Every mounted operation must be declared.
  - Every declared operation must be mounted.
  - No operation may be mounted twice.

## Relationships
- `src/modules.ts`: provides `enabledModules`, whose `mounts` (`basePath`, `routes`) supply the module routes.
- `src/app/system-routes.ts` and `src/app/config-routes.ts`: each exports a `router` that is read as a root-mounted router.
- `tests/support/routes.ts`: provides `routeTable` (imported as `@tests/routes`), which extracts `{ method, path }` entries from a router. The tests rely on it to read Express routers.

## Notes
- It uses `enabledModules` instead of a booted app because Express 5's router stack keeps no mount paths, so a booted app can't say where a sub-router was mounted.
- Out of scope on purpose: `/__test/*` (the demo extension's levers, mounted by a process option) and `express.static` (no route table, and no operation in the contract).
- The header comment says the system router is the one `src/app/routes.ts` mounts. The code also reads the config router separately.
- Failure output is a sorted list of the offending operation keys, so a failing diff names them directly.
>>>>>>> core
