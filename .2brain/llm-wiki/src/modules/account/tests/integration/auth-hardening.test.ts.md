---
source: src/modules/account/tests/integration/auth-hardening.test.ts
source_sha256: 47b37e3ad166cb5a4d8ab6211a1971a6e96cc3f02e454d4ef947645ca303172d
context_sha256: 364aa8148c35457df50c818f8529905febb03acfff9e1c9dde67f85bcd54387e
generated_at: 2026-12-14T11:46:35.899016+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/auth-hardening.test.ts

## Purpose
Integration tests for the properties that belong to `src/modules/account/rate-limits.ts` itself: the credential-endpoint rate limiter and the antibot challenge gate (`loginChallengeGate`). The global error handler is deliberately tested elsewhere, in the root-level `tests/integration/auth-hardening.test.ts`, because every module's uncaught throw passes through it.

## Key elements
- `setupTestDb()` is called at module level to prepare the test database.
- `limitersWithBudget(identityLimit, addressLimit = identityLimit)` reloads `@modules/account/rate-limits` through `withReloadedRateLimits`. It sets `NODE_AUTH_RATE_LIMIT_MAX` and `NODE_AUTH_RATE_LIMIT_ADDRESS_MAX`, and returns a fresh `credentialLimiters`. The two budgets are separate so a test can leave one bucket with room.
- `appWithBudget(identityLimit)` does one reload and returns both `credentialLimiters` and `loginChallengeGate`, mounted on an Express `POST /login` that always answers 401. Both must come from the same module instance. The gate reads the property name the identity limiter was configured with, so a second reload would leave it pointing at a limiter nobody is spending.
- `describe('credential endpoints are rate limited separately')` contains these tests:
  - Returns 429 once the budget is spent. Failures (401) count against the budget.
  - Successful responses (200) do not spend the budget (`skipSuccessfulRequests`).
  - One account's identity budget is separate from another's at the same address. The address budget is set to 50 here so the identity budget is what the test observes.
  - The limiter is mounted on the real `/account/login` route. The test checks for a `ratelimit` (draft-7) header, using `api()`, `createUser` and `PLAIN_PASSWORD`.
- `describe('loginChallengeGate — rung 3 on the block budget too')`: with `NODE_ANTIBOT_PROVIDER: 'turnstile'` and a block budget of 4, one failure each from three different accounts arms the gate. The third attempt gets 403 with error code `ANTIBOT_VERIFICATION_FAILED`.
- `describe('loginChallengeGate — rung 3 only once the identity budget is mostly spent')` contains these tests:
  - With no provider selected, the gate never engages.
  - With a provider selected, a first attempt passes through to the 401 handler.
  - With an identity budget of 4, the gate returns 403 `ANTIBOT_VERIFICATION_FAILED` on the third attempt, once failures reach half the budget.

## Relationships
- `src/modules/account/rate-limits.ts` is the subject under test. It is dynamically imported to get `credentialLimiters` and `loginChallengeGate`.
- `tests/support/rate-limit-harness.ts` provides `withReloadedRateLimits`. Each reload lets the env-configured budgets take effect on a fresh module instance.
- `tests/support/environment.ts` provides `setEnvironment`, used to set or unset `NODE_ANTIBOT_PROVIDER`.
- `tests/support/setup-test-db.ts` provides `setupTestDb`.
- `tests/support/http.ts` provides `api()`, used to hit the real app in the route-mounting test.
- `src/modules/users/tests/factories.ts` provides `createUser` and `PLAIN_PASSWORD`.
- `tests/support/api.ts` is a graph neighbor, but the file doesn't import it directly. The `@tests/http` alias may relate to it.

## Notes
- Most tests use a stub Express handler instead of the real login controller. The behavior under test belongs to the limiter, and a real controller would add a database round trip to every attempt.
- The identity-budget tests rely on the address bucket having room. If both buckets get the same small budget, whichever fills first decides every assertion.
- The challenge gate tests count prior failures, not attempts. With a budget of 4, the first two attempts stay honest and the third is challenged.
