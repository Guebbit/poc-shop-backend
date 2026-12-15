---
source: tests/integration/refusal-request-id.test.ts
source_sha256: 12c3279ccc2e89b3b6fc165799cc5d473f6ccd6a19f414fad0463834dc9f0869
context_sha256: e2a11fa4bf4a5d1723cd11bef584d2224884093e26406dc8486df4492e2f8d40
generated_at: 2026-12-14T15:47:42.962777+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/refusal-request-id.test.ts

## Purpose
Integration test verifying that a request refused by the global rate limiter (HTTP 429) still carries an `x-request-id` header and is served with `Cache-Control: no-store`. The request-id middleware is mounted before the security/limiter stack in `createApp` so that refused callers (and support) have the header to quote, since the access log sits after the limiter.

## Key elements
- `appWithGlobalLimit()` — builds a minimal Express app. It loads the real `rateLimiter` via `withReloadedRateLimits` with `NODE_RATE_LIMIT_MAX: '1'`, then mounts the real `requestIdMiddleware`, then the limiter, then a `GET /anything` route returning 200 `{}`.
- Test "answers 429 with an x-request-id" — sends two requests; asserts the second gets 429 and an `x-request-id` matching a UUID-shaped pattern.
- Test "answers 429 as no-store…" — same two-request flow; asserts 429 and `cache-control: no-store`, even though no route ran to set it.
- `afterEach(() => jest.resetModules())` — clears the module registry so each test gets a freshly loaded limiter.

## Relationships
- `src/app/request-context.ts` — supplies `requestIdMiddleware`, imported dynamically and mounted ahead of the limiter.
- `src/infrastructure/http/middlewares/rate-limit.ts` — supplies `rateLimiter` (the global limiter), imported via the harness so its env-derived budget is applied at module load.
- `tests/support/rate-limit-harness.ts` — provides `withReloadedRateLimits` (imported as `@tests/rate-limit-harness`), which reloads the limiter module with overridden env vars and extracts the export.

## Notes
- The global limit is fixed when the limiter module loads, which is why the harness and `jest.resetModules()` are needed instead of a plain static import.
- The app deliberately omits `createApp` and `installSecurity`; it only reproduces the ordering (id middleware, then limiter) that matters.
- The first request in each test consumes the single-request budget; the second is the one expected to be refused.
