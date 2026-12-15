---
source: tests/cross-cutting/limiters-before-the-idempotency-key.test.ts
source_sha256: 5c7fe88e48377f9ee45e2c37e23f4881b60addba4ef38f5ccda9f8b70fbe94bd
context_sha256: 0f7599a9ce77716817e52916c44a17a0aa075082f11a6a65e60f2620093e7a5d
generated_at: 2026-12-14T15:25:36.358164+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/limiters-before-the-idempotency-key.test.ts

## Purpose
An app-wide Jest rule check: no rate limiter may be mounted after `idempotencyKey` / `requireIdempotencyKey` on any route. The idempotency ledger replays whatever a keyed route answered for the retention window, so a limiter behind the key could store a 429 and replay that stale refusal to later retries. A second group of tests checks that the `Idempotency-Key` header declared in the OpenAPI spec matches the middleware actually mounted.

## Key elements
- **Mocks** – `cache`, `route-flag` and `upload` middlewares are replaced with mocks from `@tests/routes` (`cacheMock`, `routeFlagMock`, `storageMock`). The `rate-limit` module starts from `securityMock()`. `buildRateLimiter`, `rateLimiter`, `apiKeyLimiter` and `uploadLimiter` are overridden with no-op functions tagged with the `Symbol.for('tests.routeLabel')` label `limiter:<namespace>`. A budget added later is recognised without a list to edit.
- **`KEY_CLAIMS`** – set of the two key-claiming middleware names, `idempotencyKey` and `requireIdempotencyKey`.
- **`keyedRoutes()`** – walks `ROUTED_MODULES`, reads each router's `effectiveRouteTable`, and returns `[label, guards]` pairs for routes with a key middleware. Guards come from `guardsOn`, in mount order.
- **Describe "every budget refuses before the idempotency key is claimed"**
  - Checks that keyed routes exist.
  - Checks that at least one keyed route has a `limiter:` guard. This stops a vacuous pass.
  - Checks per route that no `limiter:` guard appears after the key guard.
- **`keyParity`** – for each route from `everyMountedRoute()`, converts `:param` to `{param}` and looks up the operation in `readSpec()`. It records whether the operation references `IdempotencyKeyHeader` or `RequiredIdempotencyKeyHeader`, and whether `idempotencyKey` or any key middleware is mounted.
- **Describe "the Idempotency-Key header and the middleware agree"**
  - Sanity checks: the optional ref and the optional mount each occur at least once, and a required ref exists exactly when a non-optional key is mounted somewhere.
  - Per route: the optional header ref is declared if and only if `idempotencyKey` is mounted.
  - Per route: any mounted key middleware has a declared key header, optional or required.

## Relationships
- `tests/support/routes.ts` provides `effectiveRouteTable`, `guardsOn` and the mock factories (`cacheMock`, `routeFlagMock`, `storageMock`, `securityMock`). The tests read the route label symbol that these helpers use.
- `tests/support/routed-modules.ts` provides `ROUTED_MODULES`, the enabled routers that `keyedRoutes()` iterates.
- `tests/support/contract-routes.ts` provides `everyMountedRoute()`, the method, path and guards for the parity checks.
- `tests/support/spec-walk.ts` provides `readSpec()`, the OpenAPI document that the parity checks read.

## Notes
- The tests read the mounted route table, so a new keyed route is covered as soon as its module is enabled.
- The required-header check is conditional: the required ref must exist exactly when some route mounts a key middleware other than the optional one. The inline comment says no core route does.
- Spec paths are derived from route paths by replacing `:name` with `{name}` and stripping a trailing slash. A route with no matching spec operation yields no refs, so it fails the parity check if `idempotencyKey` is mounted on it.
- The header comment says the required header is swept live in `tests/contract/request-contract.test.ts`; that file is not imported here.
