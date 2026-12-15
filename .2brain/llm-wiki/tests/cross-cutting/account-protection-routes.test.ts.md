---
source: tests/cross-cutting/account-protection-routes.test.ts
source_sha256: 63a9d4e9a63fea677ac8beb62c23a1b7d19095d388ac2e09ec3de646ad48a021
context_sha256: b6ac347934fe363d8829307749945ea82b273783a1ef55636760c11200f3eb7a
generated_at: 2026-12-14T15:21:14.088810+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/account-protection-routes.test.ts

## Purpose
A completeness guard for the account-protection matrix. Every write route (POST/PUT/PATCH/DELETE) mounted by the `users` module must either be a row in `PROTECTION_ROWS` or an entry in `UNOWNED_WRITES` with a stated reason. Adding a new write route fails this test until someone decides which list it belongs in, so the protection rule can't silently miss new routes.

## Key elements
- `WRITE_METHODS`: set of state-changing HTTP methods (`POST`, `PUT`, `PATCH`, `DELETE`).
- `mountedWrites()`: collects every write route across all routers of the `users` module. It uses `routersOfModule('users')` and `effectiveRouteTable(router)`. Routes are formatted as `users ${METHOD} ${path}`.
- Test 1, "lists every write route…": every mounted write must appear in the `PROTECTION_ROWS` routes or the `UNOWNED_WRITES` keys.
- Test 2, "has no stale entry…": every row and every exemption must correspond to a mounted write.
- Test 3, "never lists a route as both…": `PROTECTION_ROWS` and `UNOWNED_WRITES` must not overlap.
- Four module-level mocks of the `cache`, `route-flag`, `upload` and `rate-limit` HTTP middlewares. Their factories are `cacheMock()`, `routeFlagMock()`, `storageMock()` and `securityMock()`, taken from `@tests/routes`.

## Relationships
- `tests/support/account-protection-rows.ts`: supplies `PROTECTION_ROWS` (each with a `route`) and `UNOWNED_WRITES` (keyed by route). These are the lists being checked against the mounted routes.
- `tests/support/routed-modules.ts`: supplies `routersOfModule`, which returns the routers of the `users` module.
- `tests/support/routes.ts`: supplies `effectiveRouteTable` (which expands a router into method/path entries) and the middleware mock factories used for the four middleware mocks.

## Notes
- Route identifiers are plain strings in the form `users METHOD /path`. Entries in the rows and exemptions must match this format exactly, or they will be reported as missing or stale.
- The middleware mocks use `jest.requireActual` of `@tests/routes` inside their factories. They are needed so the routers can be loaded and their route tables read without the real middleware.
- The tests only compare route names. They don't check that a row actually enforces protection. That is up to the matrix that consumes the rows.
