---
source: tests/support/routed-modules.ts
source_sha256: 97a103906598002791cf7da958c11f776460ce9e5e8debc1a3ffb296364016b4
context_sha256: e0cad4ba4ee65fef74711f8ae70da1a20c275781616c1e278db8967960b6e80a
generated_at: 2026-12-14T16:04:39.472037+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/routed-modules.ts

## Purpose
Test support module that builds a map of every module that mounts an Express router, derived from the module registry (`src/modules.ts`). Cross-cutting tests use it to iterate over all routers without maintaining a hand-written list. A newly enabled module with `mounts` on its manifest is covered automatically.

## Key elements
- `ROUTED_MODULES: Record<string, Router>` — every routed module, keyed by its directory name under `src/modules/`. Built by calling `routedModulesOf(enabledModules)`.
- `routersOfModule(name)` — returns all routers one module serves: its own and any it mounts under another resource's URL. It matches keys on the part before `@` (`key.split('@', 1)[0] === name`). It returns an empty array if the module has none.

## Relationships
- `src/modules.ts` — supplies `enabledModules`, the registry this file reads from.
- `tests/support/routes.ts` (`@tests/routes`) — supplies `routedModulesOf`, which does the actual router collection.
- Consumed by the cross-cutting tests: `account-protection-routes.test.ts`, `authenticated-controllers.test.ts`, `limiters-before-the-idempotency-key.test.ts`, `upload-limiter-routes.test.ts` and `write-routes-are-guarded.test.ts`.
- `write-routes-are-guarded.test.ts` also catches a module folder that exists on disk but is missing from the registry.

## Notes
- This is a separate file from `@tests/routes` on purpose. That file's mock factories (`cacheMock` and others) are read via `jest.requireActual('@tests/routes')` inside `jest.mock(...)` factories. Importing the real routers there would pull in the real `rate-limit`, `cache`, `upload` and `route-flag` middlewares while that module is still evaluating, and each factory would come back `undefined`. Keeping this file apart means `@tests/routes` touches only pure helpers.
- A consuming test must declare its own `jest.mock` calls for the middleware factories before importing this file (see the header of `@tests/routes`).
- Keys can contain `@`, which marks a router mounted under another resource's URL. Use `routersOfModule` to collect all of a module's routers instead of looking up `ROUTED_MODULES[name]` directly.
