---
source: src/modules/payments/rate-limits.ts
source_sha256: acbdd3e4ffee1bdaeabaca31acf02ab6e4d540ef8d5b4601e96570351f31404a
context_sha256: 5b196cb73f85c503e412cecb1408ffc763ddc01f1bd7716dadeb38186f18fe94
generated_at: 2026-12-14T13:41:27.436283+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/rate-limits.ts

## Purpose
Declares the payments module's rate-limit budgets and turns each into Express middleware via the shared `buildRateLimiter` factory. It covers the unauthenticated webhook's forgery ceiling, a pooled budget for intent creation and sync, and three card-testing budgets on `POST /payments/:id/confirm`. It also provides a gate that triggers a human challenge once decline activity looks suspicious.

## Key elements
- `webhookLimiter`: limits refused deliveries to `POST /payments/webhook/{provider}`, keyed by address block. Verified deliveries are refunded (`skipSuccessfulRequests`), so only unverified traffic spends the budget.
- `paymentConfirmAttemptLimiter`: caps confirm attempts per account per hour, regardless of outcome.
- `paymentConfirmDeclineLimiter`: counts genuine declines per account. It reads `request.paymentConfirmDeclined`, which the controller sets, instead of the status code. It stores its counter on `request.paymentDeclineRateLimit`.
- `paymentConfirmDeclineBlockLimiter`: counts genuine declines per address block, to catch a tester rotating across accounts. It uses a larger budget than the per-account one and stores its counter on `request.paymentDeclineBlockRateLimit`.
- `paymentIntentLimiter`: one pooled per-account budget for intent creation and sync. Every request counts.
- `paymentDeclineChallengeGate`: middleware that calls `humanChallengeGate` when the account has at least one prior decline, or its address block has spent at least half its decline budget. Otherwise it calls `next()`.
- `paymentsRateLimits`: the list of all five `RateLimitBudget` objects (webhook, confirm attempts, confirm declines, confirm declines per block, intent/sync).

Budget values come from `paymentsRateLimitData` in `./rate-limits.generated`. Each budget spreads those values and adds keying and skip behavior. The budget constants themselves are not exported.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts` supplies `buildRateLimiter`, `rateLimitInfoOf`, `priorHits`, `addressBlockOf`, `KEYED_BY_ADDRESS_BLOCK` and `ACCOUNT_KEYING`.
- `src/infrastructure/http/middlewares/human-challenge.ts` supplies `humanChallengeGate`, which `paymentDeclineChallengeGate` delegates to.
- `src/types/rate-limit-budget.ts` defines the `RateLimitBudget` type, imported through `@types` (`src/types/index.ts`).
- `src/modules/payments/module.ts` lists `paymentsRateLimits` on its `rateLimits`.
- `src/modules/payments/routes.ts` is where the limiters and the gate are mounted. The file's comments say `paymentIntentLimiter` is mounted on both the intent and sync routes, and the gate comes after both decline limiters.
- Tests: `src/modules/payments/tests/unit/rate-limits.test.ts`, `src/modules/payments/tests/integration/webhook-rate-limit.test.ts` and `src/modules/payments/tests/integration/payment-velocity.test.ts`.

## Notes
- Use one `paymentIntentLimiter` instance on both routes. Two instances of the same budget would count separately.
- The gate must be mounted after both decline limiters. If a limiter did not run, its rate-limit info is missing and the check reads as "not yet".
- `priorHits` removes this request's provisional count, so the block check arms at exactly half the budget.
- The decline budgets ignore the stock `statusCode < 400` check. The route's other 409, `PAYMENT_ORDER_NOT_PAYABLE`, is a race and does not spend them.
- `paymentDeclineChallengeGate` does nothing until a human-challenge provider is configured.
- During a Redis outage the budgets count in memory (`failoverStore`), so the gate reads the fallback's numbers.
- Card-number fingerprinting is noted as waiting for a real provider adapter.
