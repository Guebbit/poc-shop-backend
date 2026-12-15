---
source: src/modules/payments/tests/unit/rate-limit-store-pair.test.ts
source_sha256: a49a6ce7cec7377ee9f2a5007f775412db9e08b0a35f565a274d86d8463a8094
context_sha256: 442e6adaebb01396964593ea9e1fb8f3069abf8652a7aceb4996dff550ab1045
generated_at: 2026-12-14T13:47:46.503969+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/payments/tests/unit/rate-limit-store-pair.test.ts

## Purpose
A unit test guarding a regression in the payment confirm route. It checks that the two rate-limit budgets mounted on `POST /payments/:id/confirm` (attempt and decline, both keyed on the account) are counted as two separate counters. They must not be reported as one hit counted twice (`ERR_ERL_DOUBLE_COUNT` from `express-rate-limit`). The generic form of the rule lives in `tests/unit/infrastructure/http/middlewares/rate-limit-store.test.ts`.

## Key elements
- **`asAccount(id)`**: a `RequestHandler` factory. It sets the request's auth context to a stubbed `AuthContext` containing only `{ id }`. It stands in for `getAuth` resolving an account, and only `.id` is read by `accountIdOf`.
- **Test suite**: `payment budgets keyed on the same account, counted through a Redis-backed store`. It has one case, `are not reported as one hit counted twice on POST /payments/:id/confirm`. An `afterEach` calls `jest.restoreAllMocks()`.
- **Test flow**:
  1. `withReloadedRateLimits` reloads `@modules/payments/rate-limits` with `NODE_RATE_LIMIT_REDIS_URL=redis://127.0.0.1:1`, an unreachable address. It returns `paymentConfirmAttemptLimiter` as `attempt` and `paymentConfirmDeclineLimiter` as `decline`.
  2. Inside the reload callback, it spies on `logger.error` from `@infrastructure/adapters/logger`. Any `Error` argument is recorded by its `code`, or by its `message` if there is no code.
  3. It builds an Express app with `asAccount('account-1')`, then `POST /confirm` with `attempt`, `decline` and a handler that returns 200.
  4. It listens on port 0 and sends one real `fetch` POST. It asserts a 200 response and closes the server in `finally`.
  5. It asserts that the recorded errors do not contain `ERR_ERL_DOUBLE_COUNT`.

## Relationships
- `tests/support/rate-limit-harness.ts`: provides `withReloadedRateLimits`, which reloads the limiter module under the given env and maps the limiters out.
- `tests/support/stub.ts`: provides `asStub`, used to build the partial `AuthContext`.
- `src/types/auth-context.ts` and `src/types/index.ts`: supply the `AuthContext` type, imported via the `@types` alias, used to type the stub built in `asAccount`.
- It also imports `@modules/payments/rate-limits` (the limiters under test) and `@infrastructure/adapters/logger`, but these are not in the neighbor list.

## Notes
- Redis is unreachable on purpose. The counters fall back to memory, but the store wrappers are the same ones a working Redis runs behind.
- With Redis configured, `express-rate-limit` tells stores apart by their `prefix`. This is the one case that fails if the store's `prefix` is dropped.
- It uses a real listener and `fetch` instead of supertest. The source says this is a store test, and a unit test may not boot the app.
- The logger spy is installed inside the reload callback, after the module reload. The spy is restored in `afterEach`.
