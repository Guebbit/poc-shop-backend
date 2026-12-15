---
source: tests/cross-cutting/step-up-auth-routes-shop.test.ts
source_sha256: 9d6567a2d40f5c19c70044dbb9a8f23bd1f6ab2b84ab1e88c787f8d0cfd8aa38
context_sha256: a00708283e429372c9e931129cbc80cf1b8eaeae6521df1bee831ce8838d36f9
generated_at: 2026-12-14T15:30:26.359004+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/step-up-auth-routes-shop.test.ts

## Purpose
A cross-cutting test that sweeps the shop module routers (cart, payments, delivery, returns, orders) to assert that step-up authentication (`requireFreshAuth` / `requireFreshAuthWhen`) is mounted on exactly the routes declared for it, at the declared tier. It is the shop half of the sweep; the core half lives in `tests/cross-cutting/step-up-auth-routes.test.ts`. It exists so a future route inherits the property instead of relying on someone remembering it.

## Key elements
- `ROUTERS`: maps module names (`cart`, `payments`, `delivery`, `returns`, `orders`) to their Express routers.
- `STEP_UP_ROUTES`: the declared table, keyed `${module} ${METHOD} ${path}`, mapping to the exact guard labels the mock records. Entries:
  - `cart POST /checkout`, `payments POST /`, `payments POST /:id/confirm`, `payments POST /:id/sync`: `requireFreshAuth(critical)`.
  - `returns POST /` and `orders POST /:id/cancel`: `requireFreshAuthWhen(critical)`. These are conditional: staff or operator actions are prompted, while the buyer's or customer's own action is not.
- `mountedStepUps()`: walks every router, collects the labels starting with `requireFreshAuth(` or `requireFreshAuthWhen(` on each route, and returns them keyed like `STEP_UP_ROUTES`. It collects all step-ups on a route, not just the first.
- Three tests:
  - No stale entry: every table key is still a mounted route.
  - `it.each` over the table: each route's guards contain the expected labels (`arrayContaining`).
  - Exactness: `mountedStepUps()` must `toEqual` `STEP_UP_ROUTES`, so there is no silent tier change and no undocumented gated route.

## Relationships
- Imports `router` from `src/modules/cart/routes.ts`, `src/modules/payments/routes.ts`, `src/modules/delivery/routes.ts`, `src/modules/returns/routes.ts` and `src/modules/orders/routes.ts`, and inspects them. Note that `delivery` is in `ROUTERS` but has no `STEP_UP_ROUTES` entry, so the exactness test fails if it ever mounts a step-up guard.
- Uses `routeSignatures`, `guardsOn`, and the mock factories (`cacheMock`, `securityMock`, `storageMock`, `authGuardsMock`) from `tests/support/routes.ts`, imported as `@tests/routes`. The mock factories replace the cache, rate-limit, upload and `@kernel/middlewares/authorizations` modules. `authGuardsMock` is what records the guard labels.
- `tests/contract/authorization-contract.test.ts` is a graph neighbor, but this file shows no direct interaction with it.

## Notes
- The guard is for cases where freshness belongs to the route (checkout, own-record changes). Where freshness belongs to the action, `shared/authorization-keys.generated.yaml` declares `stepUp:` and `requirePermission` enforces it. `delete:User` and `create:Refund` work this way, and their routes mount nothing. That path is covered by `tests/unit/kernel/step-up.test.ts`.
- The mock calls must stay above the router imports so the routers load with the mocked middlewares.
- A comment mentions `DELETE /account` carrying both a conditional and an unconditional guard. No such route is in this file's table, so that comment is carried over from the core half.
