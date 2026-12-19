---
source: tests/contract/route-spec-parity.test.ts
source_sha256: e2eeb9b0b2f1064dcb4b2ccd238a34e551aeb3705ae7bca18a723084e958d9cf
context_sha256: d091266023c2259fbdc450500c5d0ba54a9766659912c51cb90061b7ee36ff79
generated_at: 2026-12-19T12:31:25.812191+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/route-spec-parity.test.ts

## Purpose
A contract test that checks the routes the app actually mounts against the operations the bundled `openapi.yaml` declares, in both directions. A mounted route missing from the spec is an undocumented endpoint. A declared operation that nothing serves is a broken promise. The route table comes from the live Express routers, not source text, so routes registered through loops, helpers or renamed imports are still counted.

## Key elements
- `HTTP_METHODS`: the set of OpenAPI path-item keys treated as operations (`get`, `post`, `put`, `patch`, `delete`).
- `OperationKey`: a string of the form `METHOD /spec/{path}`. Both sides are reduced to this form.
- `toSpecPath`: converts Express `:id` params to OpenAPI `{id}`.
- `operationsOf(prefix, router)`: reads a router's routes via `routeTable`, prepends the mount prefix, and returns operation keys. A `/` route under a prefix collapses to the prefix itself, and under the empty root prefix it becomes `/`.
- `mountedOperations()`: collects operations from every enabled module's `mounts` (each `basePath` with its `routes`), then from the system router and the config router, both at the root.
- `declaredOperations()`: parses `openapi.yaml` (resolved relative to the repo root) and lists each path's operations whose method is in `HTTP_METHODS`.
- `isTestLever`: flags operations containing ` /__test/`. These are filtered out of both sides.
- `mounted` and `declared`: the two filtered operation lists the tests compare.
- Tests in `describe('mounted routes and the published contract')`:
  - Both lists contain more than 100 entries. This guards against a broken walker passing the other checks vacuously.
  - Every mounted operation is declared.
  - Every declared operation is mounted.
  - No operation is mounted twice.

## Relationships
- `src/modules.ts`: provides `enabledModules`. Each module's `mounts` supply the `basePath` and `routes` to read.
- `src/app/system-routes.ts`: provides `router`, the system router, which is compared at the root.
- `src/app/config-routes.ts`: provides `router`, the config router, which is compared at the root.
- `tests/support/routes.ts`: provides `routeTable` (imported as `@tests/routes`), which turns an Express router into `{ method, path }` entries.

## Notes
- The test uses `enabledModules` rather than a booted app. Express 5's router stack keeps no mount paths, so a booted `app` can't say where a sub-router was mounted, but the module registry can.
- The published contract is the `openapi.yaml` at the repo root. The test reads it directly.
- Out of scope: `/__test/*` (the demo extension's levers) and `express.static` (no route table, and no operation in the contract).
- The header comment names `src/app/routes.ts` as the file that mounts the system router. The code imports the system and config routers from `src/app/system-routes.ts` and `src/app/config-routes.ts`.
- Failure assertions compare against an empty sorted array (`toEqual([])`), so a failure lists the exact offending operations.
- The duplicate check uses `indexOf`, so it reports each repeat occurrence after the first.
