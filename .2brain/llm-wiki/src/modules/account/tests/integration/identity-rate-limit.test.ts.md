---
source: src/modules/account/tests/integration/identity-rate-limit.test.ts
source_sha256: fdb18bd74c3d6a55a493b05118ed2e9708b888e3cd5b294fdd516df795e938aa
context_sha256: f2d48b27605462bb67527d2587c12939c8ee344542a273d7d79dc189017edef7
generated_at: 2026-12-14T11:49:06.532155+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/identity-rate-limit.test.ts

## Purpose
Integration tests for the identity-keyed and address-block-keyed rate-limit dimensions ("Anti-automation Rung 1") that `src/modules/account/rate-limits.ts` adds on top of the per-address budget. The limiters are exercised against trivial Express handlers, not the real `postSignup`/`postResetRequest`, because the behavior under test belongs to the limiters themselves.

## Key elements
- `withAccountRateLimits(overrides, pick)`: wraps `withReloadedRateLimits` so the account `rate-limits` module is re-imported with env overrides (`NODE_AUTH_RATE_LIMIT_*`, `NODE_SIGNUP_RATE_LIMIT_*`, `NODE_RESET_RATE_LIMIT_*`). `pick` selects which limiter set to return.
- `asAccount`: a stand-in for `isAuth`. It reads the `x-test-account` header and sets `request.authContext` to a stubbed `AuthContext`.
- `redirectingApp(failed, limiters)`: a GET `/route` app that answers 302 and sets `request.credentialAttemptFailed`.
- `smallAddressLimiters()`: `credentialLimiters` with the address budget at 2 and the other budgets raised.
- Test suites:
  - `signedInCredentialLimiters on an authenticated route`: the budget is per account, regardless of which /24 the requests come from.
  - `credentialLimiters on a public route`:
    - A signed-in caller spends the budget of the account they name, not their own.
    - A request with an absent or blank email names no account and is not counted.
    - An unauthenticated attempt is keyed on the email it names.
  - `credentialLimiters and a failure that redirects`: a 302 spends the address budget only when the handler flags the failure. An unflagged redirect is refunded.
  - `signupLimiters`: the identity budget is spent even on successful (201) signups. The address budget is spent across different emails from the same caller.
  - `resetRequestLimiters`: the identity budget is spent on the always-200 response.
  - `address-block keying`: different IPv4 addresses in the same /24 share one budget. The visible part of the file ends partway through this suite.

## Relationships
- `src/modules/account/rate-limits.ts`: the module under test. It is loaded dynamically through `withReloadedRateLimits`, and its `credentialLimiters`, `signedInCredentialLimiters`, `signupLimiters` and `resetRequestLimiters` are used.
- `tests/support/rate-limit-harness.ts`: supplies `appAnswering`, `statusOf` and `withReloadedRateLimits`.
- `tests/support/stub.ts` (`asStub`): builds the partial `AuthContext`.
- `src/types/auth-context.ts` and `src/types/index.ts`: provide the `AuthContext` type, imported from `@types`.
- `tests/support/http.ts` (`api`), `tests/support/setup-test-db.ts` (`setupTestDb`) and `src/modules/users/tests/factories.ts` (`createUser`, `PLAIN_PASSWORD`): imported by the file. The visible portion does not use them.
- `tests/support/api.ts`: listed as a graph neighbor, but no visible interaction.

## Notes
- Each test reloads the rate-limits module with small env budgets, so counters start fresh and the other dimensions can be set high to isolate one.
- A 401 stands in for any refusal, since every status >= 400 spends a `skipSuccessfulRequests` budget.
- Client addresses are simulated with the `X-Forwarded-For` header.
- A sibling test for `contactLimiters` (in the `tasks` module) covers the same shape, per a comment in the file.
- Background is documented in `docs/understand/security-auth.md`.
