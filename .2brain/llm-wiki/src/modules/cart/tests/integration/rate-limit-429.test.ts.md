---
source: src/modules/cart/tests/integration/rate-limit-429.test.ts
source_sha256: 49dd43eaf01307ac51305c739f698d397340ee0f026c783b5e6ef78ab194ddde
context_sha256: 442e6adaebb01396964593ea9e1fb8f3069abf8652a7aceb4996dff550ab1045
generated_at: 2026-12-15T06:12:18.505898+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/rate-limit-429.test.ts

## Purpose
Integration test showing that Cart's two rate-limit budgets, `POST /cart/checkout` and `POST /cart/merge`, return a real HTTP 429 once an account has used them up, and that the budget is tracked per account. It exists because the unit tests only mock the limiter (`routes.test.ts`) or inspect its options (`rate-limits.test.ts`). Only a request through `express-rate-limit` shows the actual refusal.

## Key elements
- `asAccountOfHeader`: a stand-in `RequestHandler` for `getAuth`. It sets `request.authContext` to a stubbed `AuthContext` whose `id` is the `x-account` header, or `'anonymous'` if the header is missing. Per the comment, only `.id` is read by `accountIdOf`.
- `describe.each` over two cases:
  - `checkout`: env var `NODE_CHECKOUT_RATE_LIMIT_MAX`, limiter `checkoutLimiter`.
  - `cart merge`: env var `NODE_CART_MERGE_RATE_LIMIT_MAX`, limiter `mergeLimiter`.
- The test for each case:
  1. Reloads `@modules/cart/rate-limits` with the env var set to `'2'`.
  2. Mounts the selected limiter on a trivial Express `POST /route` handler that returns 200.
  3. Sends four requests as account `one` and expects `[200, 200, 429, 429]`.
  4. Expects the first request from account `two` to return 200.

## Relationships
- `@types` (`src/types/index.ts`, `src/types/auth-context.ts`): supplies the `AuthContext` type used for the stubbed auth context.
- `tests/support/stub.ts` (`@tests/stub`): `asStub` builds the partial `AuthContext`.
- `tests/support/rate-limit-harness.ts` (`@tests/rate-limit-harness`): `withReloadedRateLimits` re-imports the rate-limits module with the given env overrides and returns the selected limiter.
- It imports `@modules/cart/rate-limits` dynamically. It does not use the real cart routes.

## Notes
- The test uses a trivial handler on purpose. The behavior under test belongs to the limiter, not to the real route. The real route's mount is covered by `routes.test.ts`, per the file's comment.
- The limit is lowered to 2 through the environment variable, which is why the module is reloaded for each case.
- The 429 assertions depend on the limiter keying by account id, so `asAccountOfHeader` must run before the limiter.
