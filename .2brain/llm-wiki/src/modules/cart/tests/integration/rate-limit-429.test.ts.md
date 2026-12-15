---
source: src/modules/cart/tests/integration/rate-limit-429.test.ts
generated_at: 2026-12-14T12:25:49.134431+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/integration/rate-limit-429.test.ts

## Purpose
Integration test showing that Cart's two rate-limit budgets, `POST /cart/checkout` and `POST /cart/merge`, return a real HTTP 429 once an account has used them up. The budgets are counted per account. Unit tests can't show this: `routes.test.ts` mocks the limiter and `rate-limits.test.ts` only reads the options. This test sends real requests through `express-rate-limit`.

## Key elements
- `asAccountOfHeader`: a `RequestHandler` that stands in for `getAuth`. It sets `request.authContext` to a stub `AuthContext` whose `id` comes from the `x-account` header, or `'anonymous'` if the header is missing. Only `.id` is populated, because `accountIdOf` reads only that.
- `describe.each` over two budgets:
  - `checkout`: env var `NODE_CHECKOUT_RATE_LIMIT_MAX`, limiter `checkoutLimiter`.
  - `cart merge`: env var `NODE_CART_MERGE_RATE_LIMIT_MAX`, limiter `mergeLimiter`.
- The single test case for each budget:
  - It reloads the rate-limits module with the max set to `'2'`.
  - It mounts the reloaded limiter on `POST /route` of a bare Express app, behind `asAccountOfHeader`. The handler returns `200 {success: true}`.
  - It sends four requests as account `one` and expects `[200, 200, 429, 429]`.
  - It then sends one request as account `two` and expects `200`, so the budget is per account.

## Relationships
- `@modules/cart/rate-limits`: the module under test. It supplies `checkoutLimiter` and `mergeLimiter`, which are imported dynamically.
- `tests/support/rate-limit-harness.ts` (`@tests/rate-limit-harness`): supplies `withReloadedRateLimits`. The test passes it the import thunk, the env override and a limiter selector, and gets back the limiter built with that override.
- `tests/support/stub.ts` (`@tests/stub`): supplies `asStub`, which builds the partial `AuthContext`.
- `src/types/auth-context.ts` (via `@types`, `src/types/index.ts`): supplies the `AuthContext` type. It is imported as a type only.

## Notes
- The test uses a trivial handler, not the real cart routes. It checks the limiter's behaviour only. The header comment says the real route mounting is covered by `tests/unit/routes.test.ts`, and that `tests/unit/rate-limits.test.ts` reads the limiter options. Neither file is imported here.
- `request.authContext` is assigned directly, so the `Request` type must be augmented elsewhere to allow it. This file doesn't show where.
- The limit is set through an environment variable and the module is reloaded, so the limit is read when the module loads. The harness handles the reloading.
