---
source: tests/cross-cutting/identity-guards-follow-the-spec.test.ts
source_sha256: 8bad1b2546484c3b221c661e24c99519aaddb83bfad647bd342d41158494a20f
context_sha256: 4c96cd2a2017319998852ecf162f5141adc1189f419cfde285870f84c2b62cd1
generated_at: 2026-12-14T15:25:19.860044+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/identity-guards-follow-the-spec.test.ts

## Purpose
Checks that the route table and the bundled OpenAPI contract agree on which routes require a caller, in both directions. A route the spec says needs a credential must mount the guard that scheme names. A route that mounts an identity guard must be marked as needing a credential in the spec. It uses only the route table and the spec, with no database. That lets it run in the commit gate and under Stryker, which cannot detect a guard dropped from a route. It also closes a gap in the authorization sweep, which selects routes by their guard and so would silently skip a route that lost it.

## Key elements
- `GUARDS_OF_SCHEME`: maps `cookieAuth` to `requirePermissionViaCookieGuard` or `requireSessionViaCookieGuard`, and `metricsBearer` to `isMetricsScraper`. Any one guard of the pair satisfies `cookieAuth`.
- `IDENTITY_SCHEMES`: `bearerAuth` and `apiKeyAuth`, both checked by an identity guard.
- `accessByOperation`: a map built from the parsed spec's `paths`, keyed `METHOD /spec/{path}`. Each value is an `Access` with the set of named schemes and an `optional` flag. `optional` is true when `security` is empty or missing, or when any alternative is the empty `{}`.
- `operationOf(route)`: converts a mounted route to the spec's key form. It rewrites `:param` to `{param}` and strips a trailing slash.
- `APP_LEVEL_OPERATIONS`: `GET /`, `/config`, `/livez`, `/readyz` and the well-known security-text path. These are answered in `src/app.ts` outside the module routers, so the route table cannot see them. All are public in the spec.
- `mounted`: every mounted route paired with its operation key.
- Test 1: every mounted route must exist in the spec. The only spec operations without a mounted route must be exactly `APP_LEVEL_OPERATIONS`. The count `mounted.length + APP_LEVEL_OPERATIONS.length` must equal `accessByOperation.size`.
- Test 2 (`it.each` per route): the identity guard is mounted exactly when the operation is non-optional and names `bearerAuth` or `apiKeyAuth`. Each `GUARDS_OF_SCHEME` guard is mounted exactly when its scheme is named, access is non-optional, and the route is not an identity route.

## Relationships
- `tests/support/contract-routes.ts`: provides `everyMountedRoute()` and the `MountedRoute` type, which are the route-table side of the comparison.
- `tests/support/paths.ts`: provides `REPO_ROOT`, used to locate the spec file at the repository root.
- `tests/support/routes.ts`: provides `identityGuardIndex`, which tells whether a route's guard list contains an identity guard.
- The `yaml` package parses the spec.

## Notes
- A new app-level route fails the "unmounted" check until it is added to `APP_LEVEL_OPERATIONS`.
- Only `get`, `post`, `put`, `patch` and `delete` operations are read from the spec.
- Guards are not read from a second hand-kept list of routes. They are derived from the spec's own scheme names.
