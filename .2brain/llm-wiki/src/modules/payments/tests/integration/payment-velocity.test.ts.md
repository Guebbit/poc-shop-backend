---
source: src/modules/payments/tests/integration/payment-velocity.test.ts
source_sha256: 9777e58e532627ae2fab13c631745ae95b90d1e67067297014c1e3f0b818da8f
context_sha256: 0c76eaaafb41ee50509d8c9c188dcf0b7ac24642524fd9dc63b3ba5a0260aae3
generated_at: 2026-12-14T13:45:26.010479+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/integration/payment-velocity.test.ts

## Purpose
Integration tests for the card-testing velocity limits on `POST /payments/:id/confirm`. These are the attempt budget, the decline budget, the decline challenge gate, and the address-block decline budget. The tests mount the limiters on trivial Express handlers instead of the real `postPaymentConfirm`, because the behavior under test belongs to the limiters and a real payment would add a database round trip to every attempt. The header comment says `src/modules/payments/tests/unit/routes.test.ts` separately asserts that the real route mounts all three limiters in the documented order.

## Key elements
- `asAccount(id)`: middleware that sets `request.authContext` to a stubbed `AuthContext` with only `.id`. It stands in for `getAuth`.
- `declineAwareApp(declineLimiter)`: builds an app whose `/confirm` handler reads `body.outcome`. It defaults to `declined`.
  - `declined` sets `request.paymentConfirmDeclined = true` and returns 409 `PAYMENT_DECLINED`.
  - `order-lost` returns 409 `PAYMENT_ORDER_NOT_PAYABLE`.
  - Any other value returns 200.
- `limitersWithBudget(attemptLimit, declineLimit)`: reloads `@modules/payments/rate-limits` through `withReloadedRateLimits`. It sets `NODE_PAYMENT_CONFIRM_RATE_LIMIT_MAX` and `NODE_PAYMENT_DECLINE_RATE_LIMIT_MAX`. A reload is needed because `rateLimit()` reads its options only once, at construction.
- `appWithBudget(declineLimit)`: chains `paymentConfirmDeclineLimiter`, then `paymentDeclineChallengeGate`, then an always-declining handler. Both limiters come from the same module instance.
- `blockApp(accountLimit, blockLimit)`: chains `paymentConfirmDeclineLimiter`, `paymentConfirmDeclineBlockLimiter` and `paymentDeclineChallengeGate`. It also sets `NODE_PAYMENT_DECLINE_BLOCK_RATE_LIMIT_MAX`. The account comes from the `x-account` header.
- Test groups:
  - **Confirm-attempt budget:**
    - With a budget of 3, the statuses are `[200, 200, 200, 429, 429]`, so successes spend the budget too.
    - Budgets are tracked per account.
  - **Decline budget:**
    - Genuine declines spend the budget.
    - The order-lost 409 does not.
    - Successes do not.
  - **`paymentDeclineChallengeGate`:**
    - With no `NODE_ANTIBOT_PROVIDER`, the gate never engages.
    - With provider `turnstile`, the first attempt passes through with the handler's own 409.
    - Once the account has a prior decline, the gate returns 403 `ANTIBOT_VERIFICATION_FAILED`.
  - **Address-block decline budget:**
    - With a block limit of 4 and an account limit of 1000, six declines from different accounts give `[409, 409, 409, 409, 429, 429]`.
    - Successes and order-lost 409s never spend it.
    - A further test with `turnstile` set covers challenging a first-time account once the block has spent half its budget. The visible content cuts off before that test finishes.

## Relationships
- `src/modules/payments/rate-limits.ts`: the module under test. It supplies `paymentConfirmAttemptLimiter`, `paymentConfirmDeclineLimiter`, `paymentConfirmDeclineBlockLimiter` and `paymentDeclineChallengeGate`. It is imported dynamically, so it can be re-evaluated with different environment values.
- `src/types/auth-context.ts` and `src/types/index.ts`: supply the `AuthContext` type, imported via `@types`.
- `tests/support/rate-limit-harness.ts`: provides `withReloadedRateLimits` (`@tests/rate-limit-harness`).
- `tests/support/environment.ts`: provides `setEnvironment` (`@tests/environment`), used to set or unset `NODE_ANTIBOT_PROVIDER`.
- `tests/support/stub.ts`: provides `asStub` (`@tests/stub`), used to build the partial `AuthContext`.

## Notes
- Each test builds a fresh app and fresh limiters, so request counts do not carry over between tests.
- All `supertest` requests come from one address, so they fall in the same address block. The block tests vary only the `x-account` header.
- The limiter reload follows the same recipe as `auth-hardening.test.ts#limitersWithBudget`.
- The limiter that reads `paymentConfirmDeclined` and the gate must come from the same reloaded module instance, because the gate reads the property name the decline limiter was configured with.
- The tests set `request.authContext` and `request.paymentConfirmDeclined`, so Express's `Request` must be augmented with those fields somewhere.
