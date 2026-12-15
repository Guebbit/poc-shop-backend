---
source: tests/support/contract-routes.ts
source_sha256: 1833d116dcc38611ca3bb34a7ec0a7fef9ac815517bf68f6d97d918b16c269a9
context_sha256: c6e0aa30b8f841dca25527ccf420cc3079539a068fcfb1b9aa3a94c8ef6e078a
generated_at: 2026-12-14T15:59:13.935178+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/contract-routes.ts

## Purpose
Test-support helper that lists every endpoint mounted across the whole app, giving each one's method, absolute path, and effective guard chain. It is the contract layer's view of `effectiveRouteTable`. It lives apart from `@tests/routes` because importing `enabledModules` pulls in every module's event subscriptions and demo seeding, a cost the per-module route unit tests shouldn't pay.

## Key elements
- `MountedRoute` (interface): one mounted endpoint.
  - `method`: uppercased HTTP method.
  - `path`: absolute path, i.e. module `basePath` plus the router's own path.
  - `guards`: router-level and per-route guards, in the order they run.
  - `permissions`: the `PermissionAsk[]` from every `requirePermission` guard on the route. It is empty if the route has none.
- `everyMountedRoute()`: returns one `MountedRoute` row per method/path pair mounted by any enabled module. It flattens each module's `mounts` (defaulting to `[]`). For each mount it calls `effectiveRouteTable(routes)`, prefixes `basePath` to the path, and builds `guards` as `[...applies, ...chain]`.

## Relationships
- Imports `effectiveRouteTable` and the `PermissionAsk` type from `@tests/routes` (`tests/support/routes.ts`) and reuses its per-router route reading.
- Imports `enabledModules` from `src/modules.ts` as the source of mounts (`basePath`, `routes`).
- It is the shared route inventory for the contract and cross-cutting tests, which are its graph neighbors:
  - `tests/contract/authorization-contract.test.ts`
  - `tests/contract/ownership-contract.test.ts`
  - `tests/cross-cutting/api-key-security.test.ts`
  - `tests/cross-cutting/contract-error-declarations.test.ts`
  - `tests/cross-cutting/identity-guards-follow-the-spec.test.ts`
  - `tests/cross-cutting/limiters-before-the-idempotency-key.test.ts`

## Notes
- It walks each module's own router, not the assembled `app`. `app.use(basePath, router)` nests a module as one opaque middleware layer, and `effectiveRouteTable` only reads a flat router's own routes. The same reason is given for `routes.test.ts` walking modules individually.
- Guard order in `guards` is applies first, then chain, which is the actual run order.
