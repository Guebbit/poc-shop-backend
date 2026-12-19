---
source: src/modules/payments/routes.ts
source_sha256: 00bfbbc3a882d8366f3cdcc8dae1b2ad5a4f867ea0c4f0c7705ef94f36f3d7ad
context_sha256: 5d30626b58cb8cf8f0cc50b4528447ccefa5932af2b99aff83ac745765a99454
generated_at: 2026-12-19T11:56:33.690868+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/routes.ts

## Purpose
Defines the Express router for the payments module. It sets the order of public and authenticated routes and attaches the permission, fresh-session, idempotency, caching and rate-limit middleware to each one. The route-level guards are the file's main job.

## Key elements
- `router`: the exported Express `Router`.
- **Above the auth wall (public)**
  - `POST /webhook/:provider`: provider callback, limited by `webhookLimiter`. It has no session auth because the caller is a machine that signs the raw body.
  - `GET /methods`: lists payment methods, using `environmentCache`.
- `router.use(getAuth, isAuth)`: everything declared after it requires authentication.
- **Staff read routes** (`display:Payment`, with `privateNoCache`, or `noStore` for the POST)
  - `GET /`: `getPayments`.
  - `POST /search`: `getPayments`.
  - `GET /refunds`: `getRefunds`.
  - `GET /attention`: `getPaymentAttention`.
  - `GET /attention/counts`: `getPaymentAttentionCounts`.
- **Customer routes** (`checkout:Cart` plus `requireFreshAuth('critical')`)
  - `POST /`: `postPayment` freezes an order's price. It uses `paymentIntentLimiter` and has no idempotency key.
  - `POST /:id/confirm`: `postPaymentConfirm`. It adds `paymentConfirmAttemptLimiter`, `paymentConfirmDeclineLimiter`, `paymentConfirmDeclineBlockLimiter`, `paymentDeclineChallengeGate` and `idempotencyKey`.
  - `POST /:id/sync`: `postPaymentSync`. It shares `paymentIntentLimiter` with `POST /` and has no idempotency key.
- **Refund routes** (`create:Refund`)
  - `POST /:id/refunds`: `postPaymentRefund`, with a required idempotency key (`requireIdempotencyKey`, operation `refund`, subject param `id`).
  - `POST /:id/refunds/sync`: `postPaymentRefundsSync`, with no idempotency key.
  - `POST /:id/refunds/:refundId/settle`: `postPaymentRefundSettle`, with an optional `idempotencyKey`.
  - `POST /:id/refunds/:refundId/cancel`: `postPaymentRefundCancel`, with an optional `idempotencyKey`.
- `POST /:id/reconcile`: `postPaymentReconcile`, guarded by `update:Payment`.
- `GET /:id` and `GET /:id/refunds/:refundId`: `getPayment` and `getRefund`. They have no permission guard because the service scopes the read. A stranger's payment returns the same 404 as a missing one.

## Relationships
- `@kernel/middlewares/authorizations` provides `getAuth`, `isAuth`, `requirePermission` and `requireFreshAuth`.
- `@infrastructure/http/middlewares/idempotency` provides `idempotencyKey` and `requireIdempotencyKey`.
- `@infrastructure/http/middlewares/cache` provides `environmentCache`, `noStore` and `privateNoCache`.
- `./rate-limits` supplies the webhook, intent and confirm limiters and the decline challenge gate.
- Each route hands off to a handler in `./controllers/`. This includes the imported but unlisted controllers `post-payment`, `post-payment-sync`, `post-payment-webhook` and `post-payment-refunds-sync`.

## Notes
- **Route order matters.**
  - The webhook and `/methods` must stay above the auth wall.
  - `GET /:id` is declared after the literal GETs (`/refunds`, `/attention`, `/attention/counts`) so it doesn't swallow them.
  - `/:id/refunds/sync` is declared before the `/:id/refunds/:refundId/...` POSTs.
- **Refund step-up.** The refund routes have no `requireFreshAuth` because the `create:Refund` key carries `stepUp: critical` in `shared/authorization-keys.generated.yaml`. `POST /:id/refunds/sync` and the settle and cancel routes use the same key, so they get the same step-up.
- **Why `POST /` has no idempotency key.** The comment says the idempotency ledger would store the response, `clientSecret` included.
- **Why settle, cancel and reconcile need no key.** The record itself refuses a repeat with a 409.
- **`cart` owns `checkout:Cart`.** Payments only mounts it.
- **`reconcile` has no step-up.** `update:Payment` carries none, because nothing moves and the audit row keeps the reason.
