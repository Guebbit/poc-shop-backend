---
source: src/modules/payments/tests/unit/routes.test.ts
source_sha256: aeb9e73aecd309e11d84fd692d814580bd021b09b591393fc640e9ae62f8b6bc
context_sha256: 0553705be2ba43f757180b6df9b71f529a75ff83c3a23eae838b13847c36751b
generated_at: 2026-12-14T13:48:15.927141+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/unit/routes.test.ts

## Purpose
Unit test that pins the payments route table's shape and its security guards. It checks which endpoints exist and in what order, which sit above or below the auth wall, which are admin-only, and how the confirm, sync and intent guard chains relate. It also covers the order-payment router. Its module docblock explains the reasoning: money routes require auth, while the provider webhook and `GET /methods` are public by design.

## Key elements
- **Constants**
  - `WEBHOOK` (`POST /webhook/:provider`) and `METHODS` (`GET /methods`) are the two routes ahead of the auth wall.
  - `INTENT_BUDGET` (`payments-intent-sync`) is the rate-limit namespace that `POST /intent` and `POST /:id/sync` share.
- **`withoutHandler(signature)`**: returns a route's guard list from `guardsOn(router, …)` without the final handler, so two routes' guards can be compared.
- **Tests (in `describe('payment routes')`)**
  - The exact list and order of 15 route signatures on `router`.
  - Every route except the webhook and methods route contains `isAuth`.
  - The webhook and methods routes contain neither `isAuth` nor `getAuth`.
  - The webhook carries the `payment-webhook` rate limit.
  - The webhook is declared first, at index 0, because `router.use(getAuth, isAuth)` applies only to routes declared after it.
  - The admin-guarded set is the staff reads (`GET /`, `POST /search`, `GET /refunds`, `GET /attention`) plus the refund routes (create, sync, settle, cancel). It is computed from `routeTable` permissions, ignoring the shopper-only `checkout:Cart` rule.
  - `POST /:id/sync` has the same guards as `POST /:id/confirm`, except that confirm adds `payments-confirm-attempts`, `payments-confirm-declines`, `payments-confirm-declines-block`, `paymentDeclineChallengeGate` and `idempotencyKey`, and has no `INTENT_BUDGET`. Sync's own list is asserted to be `getAuth`, `isAuth`, `requirePermissionGuard`, `(anonymous)`, `INTENT_BUDGET`.
  - `POST /` and `POST /:id/sync` have identical guards, and neither has `idempotencyKey`. Confirm does not carry `INTENT_BUDGET`.
  - `orderRouter` mounts `GET /:id/payments` and `POST /:id/payments` with specific guard lists. The POST route is permission-guarded and idempotent.

## Relationships
- Imports `router` from `src/modules/payments/routes.ts` and `orderRouter` from `src/modules/payments/order-routes.ts`. These are the two routers under test.
- Imports `routeSignatures`, `routeTable` and `guardsOn` from `tests/support/routes.ts` (the `@tests/routes` alias). These helpers read the routers' signatures, permissions and guard names.
- The rate-limit middleware (`@infrastructure/http/middlewares/rate-limit`) is mocked with `securityMock()` from the same support module. Limiters therefore show up as named guards.

## Notes
- The test works on guard names, not behavior. Closures with no name appear as `(anonymous)`, which is why whole guard lists are compared instead of individual guards.
- Changing the route order, adding a session guard to the webhook, or reordering the auth wall will break these tests. The comments say this is intended, because moving the webhook below the wall would silently stop provider deliveries.
- The `POST /intent` route is not in the signature list. The list has `POST /`, and the tests treat that route as the intent route.
