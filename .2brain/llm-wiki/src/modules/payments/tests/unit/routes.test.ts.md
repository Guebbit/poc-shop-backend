---
source: src/modules/payments/tests/unit/routes.test.ts
source_sha256: d3f2c2f68d5f69ce1c7e7d2a49fb58e8b0f3945db85b216853d043db97ce7121
context_sha256: 0553705be2ba43f757180b6df9b71f529a75ff83c3a23eae838b13847c36751b
generated_at: 2026-12-19T12:04:00.143884+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/unit/routes.test.ts

## Purpose
Unit tests that pin the payments route table: which endpoints are mounted, in what order, and which guards (auth, permission, rate-limit, idempotency) each carries. The tests exist because the order and guards are security rules. The webhook and `GET /methods` sit above the auth wall, and everything else is authenticated at the router level. Only the refund and offline-record routes, plus the staff reads, are admin-only.

## Key elements
- **Constants**
  - `WEBHOOK` is `POST /webhook/:provider`. It authenticates by signing its body.
  - `METHODS` is `GET /methods`. It is public.
  - `INTENT_BUDGET` is `payments-intent-sync`. It is the rate-limit namespace that `POST /intent` and `POST /:id/sync` share.
- **`withoutHandler(signature)`** returns a route's guard list minus the final handler. This lets two routes' guards be compared directly.
- **`describe('payment routes')`** holds these checks:
  - The exact list and order of 17 route signatures on `router`.
  - Every route except `WEBHOOK` and `METHODS` contains `isAuth`.
  - `WEBHOOK` and `METHODS` have neither `isAuth` nor `getAuth`.
  - `WEBHOOK` carries the `payment-webhook` rate limit.
  - `WEBHOOK` is declared first, which is how it ends up before `router.use(getAuth, isAuth)`.
  - Admin-guarded routes: the permission-guarded set, excluding the shopper's `checkout:Cart` rule, must equal a specific list of 10 routes. These are the staff reads, refund, refund sync, settle, cancel and reconcile.
  - `POST /:id/sync` and `POST /:id/confirm` share a guard prefix. The test explains the differences.
    - `confirm` adds `payments-confirm-attempts`, `payments-confirm-declines`, `payments-confirm-declines-block`, `paymentDeclineChallengeGate` and `idempotencyKey`.
    - `sync` instead has `INTENT_BUDGET`.
  - `POST /` and `POST /:id/sync` have identical guards, and neither has `idempotencyKey`. `confirm` lacks `INTENT_BUDGET`.
  - `orderRouter` exposes `GET /:id/payments` and `POST /:id/payments`, with their exact guard lists.

## Relationships
- Imports `router` from `src/modules/payments/routes.ts` and `orderRouter` from `src/modules/payments/order-routes.ts`. These are the objects under test.
- Uses `routeSignatures`, `routeTable`, `guardsOn` and `securityMock` from `tests/support/routes.ts` (the `@tests/routes` alias). They introspect routers and supply the rate-limit mock.
- Mocks `@infrastructure/http/middlewares/rate-limit` with `securityMock()`.

## Notes
- Guards are compared by name. The fresh-auth closure appears as `(anonymous)`, so the `sync` vs `confirm` check compares whole lists instead of naming that guard.
- Changing the route order or adding an endpoint requires updating the hard-coded signature lists. Moving the webhook below the auth wall would break it silently at runtime, and the order test catches that.
- The `/intent` route deliberately has no `idempotencyKey`, because the ledger would store the response, `clientSecret` included.
