---
source: tests/unit/infrastructure/http/middlewares/rate-limit-build.test.ts
generated_at: 2026-12-14T16:22:28.602138+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/http/middlewares/rate-limit-build.test.ts

## Purpose
Unit tests for `buildRateLimiter` and `chargeBudget`, which turn a declared `RateLimitBudget` into a working Express rate-limit middleware. The tests drive the built middleware with hand-made request/response stubs and the in-process store (the suite blanks the `limits` Redis URL). The refusal's body and audit behaviour are tested separately in `rate-limit.test.ts`.

## Key elements
- `budgetOf(limit, overrides)` — creates a unique `RateLimitBudget` per case (incrementing `sequence`, its own namespace and its own `UNIT_BUILD_LIMIT_` plus the sequence number as the environment variable, set via `setEnvironment`), so cases never share counters or limits. Defaults: 60 s window, `keyedBy: 'address'`, `audited: false`.
- `hit(limiter, extra, statusCode)` — sends one request through a limiter using a stubbed `Response` (header map, `on`/`once` listeners, `status().json()`) and a stubbed `Request` (ip `203.0.113.9`, `GET /x`). It returns an `Outcome` (`passed`, `status`, `headers`, `request`, `response`). For passed requests it fires the stored `finish` listeners, so the library can settle skipped-success counts.
- `passes`, `waitOf`, `fits` — small wrappers returning whether a request passed, a charge's `retryAfterSeconds`, and a charge's `allowed`. `waitOf` and `fits` call `chargeBudget`.
- `afterEach` calls `resetEnvironment()`.
- Test groups:
  - **the limit** — a 429 after `limit` requests; draft-11 `RateLimit` and `RateLimit-Policy` headers with no `X-RateLimit-*`; no partition key or address in headers; stacked budgets listed together; a skipped request adds no headers; a refusal carries `r=0` and a `Retry-After` of at least 1.
  - **the window** — a numeric `windowMs` is used as given, and `'shared'` takes `rateLimitConfig().NODE_RATE_LIMIT_WINDOW_MS`.
  - **skipSuccessfulRequests** — successful requests are refunded when on, failed (401) ones stay spent, and by default successes are spent.
  - **optional hooks** — `keyGenerator`, address bucketing by default, `requestWasSuccessful`, `requestPropertyName` read back through `rateLimitInfoOf`, and `skip`.
  - **escalation** — uses `escalation: { doublings }` with fake timers (`setImmediate` and `nextTick` left real) to check the lockout window doubles for a key that hits the cap again. The visible content ends partway through this group.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts` — the unit under test; supplies `buildRateLimiter`, `chargeBudget` and `rateLimitInfoOf`.
- `src/types/rate-limit-budget.ts` / `@types` — supply the `RateLimitBudget` type that `budgetOf` builds.
- `src/infrastructure/http/config.ts` — `rateLimitConfig()` supplies the expected shared window.
- `tests/support/stub.ts` — `asStub` creates the typed request and response doubles.
- `tests/support/environment.ts` — `setEnvironment` and `resetEnvironment` control the per-budget limit variables.
- `src/infrastructure/adapters/logger.ts` — `logger` is imported alongside the other dependencies; the visible portion does not use it.
- `src/modules/inventory/services/availability.ts` and `src/types/index.ts` — listed as graph neighbours, but the visible portion does not directly use them.

## Notes
- Each budget gets its own env variable and namespace. Reusing one would leak counters between tests.
- Stacked-budget behaviour is tested by passing the same request and response through two limiters, as `app.use` chaining would.
- `hit` replaces `response.status` so it can resolve `passed = false` when the refusal handler runs.
- The escalation test restores nothing visibly past the `try` block here; its cleanup lies beyond the visible content.
