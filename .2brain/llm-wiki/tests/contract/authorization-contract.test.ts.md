---
source: tests/contract/authorization-contract.test.ts
source_sha256: d43d60b4b5240b2d143aa6f2fad38916ba9f7d40c6703f76c4235e7370f4a023
context_sha256: 85a8e4494d602e61d0ed63d93bbdbabf982685c4a00907cfb74ff3252ac77f3c
generated_at: 2026-12-14T15:17:28.320693+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/contract/authorization-contract.test.ts

## Purpose
A table-driven contract sweep of route authorization. It checks that every route mounting an identity guard answers 401 to a callerless request. It also checks that every route behind `requirePermission` answers 403 to exactly the tenant personas the generated role file (`authorization-roles.generated.yaml`) says lack the rule. It replaces per-module 401/403 cases with one case per route, derived from the permission model rather than hand-maintained.

## Key elements
- `PLACEHOLDER_ID` / `fillParams(path)`: replaces each `:param` segment with a well-formed 24-character id that matches no record. The guard runs before per-field validation, so the id should not change a 401/403.
- `request(method, path)`: dispatches to supertest's `api().get/post/put/delete/patch` through a `switch`, which avoids an unsafe indexed call. `HttpMethod` is the verb union.
- `routes`: `everyMountedRoute()`, the router's own route list.
- `signature(route)`: builds the `METHOD path` string used as the test title.
- Unauthenticated suite: selects routes where `identityGuardIndex(route.guards) >= 0` (covers both `isAuth` and `isAuthOrCredential`). It sends no caller and expects 401.
- `TENANT_PERSONAS`: `unverified`, `customer`, and every `PRESET_ROLES` entry with `scope === 'tenant'` except `system`. The administrator is included.
- Permission suite: selects routes with `permissions.length > 0`. For each persona it computes `allowed` as `route.permissions.every(ask => holds(callerAs(role), ask.action, ask.subject))`. It then authenticates via `authenticateAsRole(role)` and asserts `(status === 403) === !allowed`.

## Relationships
- `src/kernel/ability.ts`: supplies `holds`, which asks the same question the `requirePermission` guard asks.
- `src/kernel/permissions.ts`: supplies `PRESET_ROLES`, from which the persona list is derived.
- `tests/support/contract-routes.ts`: supplies `everyMountedRoute`.
- `tests/support/callers.ts`: supplies `callerAs`, which builds a caller for a role.
- `tests/support/http.ts`: supplies `api` and `authenticateAsRole`.
- `tests/support/routes.ts`: supplies `identityGuardIndex`.
- `tests/support/setup-test-db.ts`: `setupTestDb()` is called at module top level.
- `tests/support/contract.ts`: pulled in by a side-effect import of `@tests/contract`.
- `tests/support/api.ts` is a listed neighbor, but no direct use appears in this file.
- The `tests/cross-cutting/step-up-auth-routes.test.ts` and `tests/cross-cutting/step-up-auth-routes-shop.test.ts` files are graph neighbors, but this file does not reference them.

## Notes
- Routes are picked by the guard they actually have. A route that loses its guard drops out of the sweep instead of failing. The header says a separate cross-cutting spec test covers missing guards.
- The header also names sibling contract files that cover other concerns: one aims a permitted role at another customer's row, and one sweeps request bodies.
- "Allowed" does not mean 200. A placeholder id or empty body may still produce 404 or 422. The only assertion is that the status is not 403.
- A route with stacked guards is open only to a role holding every required permission.
- Tenant-scope roles never hold platform-scope rules, so platform routes are expected to return 403 for all of these personas.
- `system` is excluded because it is a job actor that no account is assigned and nobody logs in as.
- The persona list is derived from `PRESET_ROLES`, so a role added to the YAML is never silently skipped.
- All personas are checked inside a single `it` per route, so a failure does not name the persona that failed.
