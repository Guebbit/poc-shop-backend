---
source: tests/cross-cutting/identity-guards-follow-the-spec.test.ts
source_sha256: 8bad1b2546484c3b221c661e24c99519aaddb83bfad647bd342d41158494a20f
context_sha256: 4c96cd2a2017319998852ecf162f5141adc1189f419cfde285870f84c2b62cd1
generated_at: 2026-12-19T12:32:49.094215+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/identity-guards-follow-the-spec.test.ts

## Purpose
A database-free test that checks the route table and the bundled OpenAPI spec agree, in both directions, on which routes need a caller. A route whose spec `security` names a credential scheme must mount the matching guard. A route that mounts an identity guard must be one the spec marks as needing a credential. It exists because the authorization sweep (`tests/contract/authorization-contract.test.ts`) selects routes by their guard. A route that loses its guard would drop out of that sweep silently instead of failing. Because it needs no database, it runs in the commit gate and under Stryker. Stryker has no mutator that removes an argument, so it cannot detect a dropped guard.

## Key elements
- `GUARDS_OF_SCHEME`: maps `cookieAuth` to `requirePermissionViaCookieGuard` or `requireSessionViaCookieGuard`, and `metricsBearer` to `isMetricsScraper`. Any one guard in a list is enough.
- `IDENTITY_SCHEMES`: `bearerAuth` and `apiKeyAuth`. These are checked by an identity guard, via `identityGuardIndex`.
- `accessByOperation`: a map built from the spec's paths, covering get, post, put, patch and delete. Keys look like `METHOD /spec/{path}`. Each value is an `Access` object with the set of schemes named by any alternative, and an `optional` flag. `optional` is true when `security` is `[]` or when any alternative is empty (`{}`).
- `operationOf(route)`: turns a mounted route into a spec-style key. It rewrites `:param` as `{param}` and strips a trailing slash.
- `APP_LEVEL_OPERATIONS`: `GET /`, `/config`, `/livez`, `/readyz` and the well-known security text operation. These are answered in `src/app.ts` outside any module router, so the route table can't see them. All are public in the spec.
- `mounted`: every mounted route paired with its operation key.
- Test 1: every mounted route must have a spec operation. The only spec operations with no mounted route must be exactly `APP_LEVEL_OPERATIONS`. The count `mounted.length + APP_LEVEL_OPERATIONS.length` must equal the number of spec operations.
- Test 2 (`it.each` per route): a route has an identity guard exactly when the access is not optional and names an identity scheme. For `cookieAuth` and `metricsBearer`, a route has a guard from that scheme's list exactly when the access is not optional, names the scheme, and doesn't need identity.

## Relationships
- `tests/support/contract-routes.ts`: provides `everyMountedRoute()` and the `MountedRoute` type (`method`, `path`, `guards`), which are the route-table side of the comparison.
- `tests/support/paths.ts`: provides `REPO_ROOT`, used to locate the root spec file.
- `tests/support/routes.ts`: provides `identityGuardIndex`, which detects whether a route's guard list contains an identity guard.

## Notes
- The guard names for non-identity schemes are hardcoded in `GUARDS_OF_SCHEME`. They are not derived from a list of routes.
- A new app-level route fails the first test until it is added to `APP_LEVEL_OPERATIONS`. The canary count is exact, not "at least".
- Optional or public operations (`security: []` or an empty alternative) must mount no identity, cookie or metrics guard.
- The file's header comment points to a contract-testing doc section ("patterns") for further background.
