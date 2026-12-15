---
source: tests/unit/infrastructure/http/middlewares/rate-limit-build.test.ts
source_sha256: c84f0b63b055189a161176d843616289bbbfc38b0ddeddc641049433987da5df
context_sha256: b43aad667cfc4e31ff67cd9fd3d61e379c4a9bf694c8c45fefaebfb12e9ecb2c
generated_at: 2026-12-15T06:43:51.712736+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/rate-limit-build.test.ts

## Purpose
Unit tests for `buildRateLimiter` and `chargeBudget`, which turn a declared `RateLimitBudget` into a working limiter. The tests drive the built middleware with hand-made Express request and response stubs and the in-process store (the suite blanks the `limits` Redis URL). The refusal's body and audit are covered in a separate file, `rate-limit.test.ts`.

## Key elements
- `budgetOf(limit, overrides)` builds a `RateLimitBudget` with a unique namespace, name and environment variable per call (a module-level `sequence` counter). It sets that variable via `setEnvironment`, so no case shares a counter or limit with another. Defaults are `windowMs: 60_000`, `keyedBy: 'address'`, `bounds: 'unit'` and `audited: false`.
- `hit(limiter, extra, statusCode)` sends one request through a limiter and returns an `Outcome` (`passed`, `status`, `headers`, `request`, `response`).
  - The response stub records headers via `setHeader`, `append` (comma-joined) and `getHeader`/`removeHeader`.
  - It registers `on`/`once` listeners, and `finish` listeners fire after a passed request so the library can settle skipped-success counts.
  - It wraps `status()` to detect a refusal.
- `passes`, `waitOf` and `fits` are small helpers. `passes` says whether a request got through. `waitOf` and `fits` return `retryAfterSeconds` and `allowed` from `chargeBudget(budget, key)`.
- `afterEach` calls `resetEnvironment()`.
- Test groups:
  - **the limit**
    - A request over the limit gets a 429.
    - Headers are the named draft-11 `ratelimit` and `ratelimit-policy` entries, with no `x-ratelimit-*`.
    - Headers never name the caller (no `pk=`, no address).
    - Stacked budgets are all listed in one policy header.
    - A skipped request adds no headers.
    - A refusal carries its own entry once, with `r=0` and a `Retry-After` of at least 1.
  - **the window**
    - A numeric `windowMs` is used as given.
    - `'shared'` takes `NODE_RATE_LIMIT_WINDOW_MS` from `rateLimitConfig()`.
  - **skipSuccessfulRequests**
    - Successful requests are refunded.
    - Failed requests (for example 401) stay spent.
    - The default spends the budget on every request.
  - **optional hooks**
    - `keyGenerator`.
    - The default address bucketing.
    - `requestWasSuccessful`.
    - `requestPropertyName`, read back with `rateLimitInfoOf`.
    - `skip`.
  - **escalation**
    - Uses `escalation: { doublings: 2 }` with fake timers to check that the lockout window grows when a key hits the cap again.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts` is the unit under test. The file imports `buildRateLimiter`, `chargeBudget` and `rateLimitInfoOf` from it.
- `src/infrastructure/http/config.ts`: `rateLimitConfig()` supplies `NODE_RATE_LIMIT_WINDOW_MS`, the expected value for the `shared` window.
- `src/types/rate-limit-budget.ts`, re-exported through `@types`: provides the `RateLimitBudget` shape that `budgetOf` builds.
- `tests/support/stub.ts` (`asStub`) types the partial `Request` and `Response` doubles.
- `tests/support/environment.ts` (`setEnvironment`, `resetEnvironment`) sets per-budget limit variables and restores them after each test.
- `src/infrastructure/adapters/logger.ts` is imported (`logger`). Only the imports are visible in the shown portion, so how it is used is not shown.

## Notes
- Each budget gets its own namespace and environment variable, so cases stay isolated even though the in-process store is shared.
- The escalation test uses `jest.useFakeTimers({ doNotFake: ['setImmediate', 'nextTick'] })`. `hit` relies on `setImmediate` to flush, so faking it would hang the tests.
- `hit` resolves `passed` as `false` by wrapping `response.status`. A refusal is therefore detected by `status()` being called, not by a flag from the library.
- `src/modules/inventory/services/availability.ts` and `src/types/index.ts` are graph neighbors. The shown portion of the file does not use the inventory service directly.
