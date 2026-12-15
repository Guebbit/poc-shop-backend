---
source: src/modules/account/tests/integration/device-cookie-budget.test.ts
source_sha256: f90450d703fa17820004c2d5e8a48ff35df4a59e01ca004fd9a36cc1a842b9cc
context_sha256: 8f80afdb7ce5b1d82bfa7b17d2910ae335814c9cdeabf6d11a9c381e191391f4
generated_at: 2026-12-14T11:47:37.246040+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/device-cookie-budget.test.ts

## Purpose
Integration tests for the per-account login rate limit and the familiar-device cookie (`__Host-device`). They check that a browser which previously signed in to an account bypasses the budget an attacker has used up, so the budget can't be used to lock the owner out. They also check that a forged cookie gets its own small budget. The limiter tests run against trivial handlers. One test goes through the real `/account/login` route to check when the cookie is issued.

## Key elements
- `withAccountRateLimits(overrides, pick)` binds `withReloadedRateLimits` to `@modules/account/rate-limits`. It reloads the module under overridden `NODE_AUTH_RATE_LIMIT_*` env values and returns whatever `pick` selects.
- `SMALL_ACCOUNT_BUDGET` sets the per-account max to 2 and sets the address, block and device maxes to 500, so only the account budget can trip.
- `guess(app, email, cookie?)` posts a wrong-password attempt to `/route` and adds a `Cookie` header if one is given.
- `deviceCookieAfterLogin(email)` logs in through the real route and returns the `__Host-device` cookie as a `Cookie` header value. It throws if the response sets no such cookie.
- `describe('the device cookie, as issued')` tests that a successful login sets an HttpOnly device cookie and a failed login sets none.
- `describe('the per-account credential budget')` has these cases:
  - A stranger gets 401 twice, then 429.
  - The owner's cookie still gets 401 (not 429) after the budget is exhausted.
  - One account's cookie doesn't help against another account (`victim@example.com`).
  - A signed-in owner with a cookie still hits 429 when guessing at another account. An injected middleware sets `request.authContext`.
  - A forged cookie gets a separate device budget of 2. Requests with no cookie aren't counted in it.

## Relationships
- `src/modules/account/rate-limits.ts`: provides `credentialLimiters`, which are loaded dynamically and mounted on the test app.
- `tests/support/rate-limit-harness.ts`: provides `appAnswering`, `statusOf` and `withReloadedRateLimits`.
- `tests/support/http.ts` (`api`): drives the real `/account/login` route.
- `tests/support/cookies.ts` (`setCookie`): reads the `Set-Cookie` header.
- `tests/support/setup-test-db.ts`: `setupTestDb()` prepares the database.
- `src/modules/users/tests/factories.ts`: `createUser` and `PLAIN_PASSWORD` seed a user and supply their password.
- `tests/support/stub.ts` (`asStub`) and `@types` (`AuthContext`): used to fake the auth context.

## Notes
- The tests that need the owner's cookie call `createUser` and `deviceCookieAfterLogin` before building the limiter app.
- Limiter modules are reloaded per call, so each test gets fresh limiter state under its own env overrides.
- Most cases expect `appAnswering(401, true, ...limiters)` to answer 401 until a limiter returns 429. The second argument's meaning isn't visible here.
- The module doc mentions longer lockouts on repeated lockout, but nothing in this file tests that.
