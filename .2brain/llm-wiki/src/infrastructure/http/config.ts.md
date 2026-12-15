---
source: src/infrastructure/http/config.ts
source_sha256: 720b75043b4374934b80949f2005c037d1bc6972b1dc5bc77b30f9e4282934fc
context_sha256: d227fbb30a5dce6656c9728500b4217ff134cab7f3ff8f85e56a980f9e653f6a
generated_at: 2026-12-14T10:56:24.845247+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/config.ts

## Purpose
Declares the HTTP layer's configuration as typed, validated config slices built with `defineConfig`. It covers this deployment's own addresses, the rate limiter's window and Redis store, upload limits, the response cache's bounds, the idempotency ledger's retention, SSE stream caps, and a factory for per-budget rate-limit slices.

## Key elements
- `siteConfig` (`site`): `NODE_URL`, `NODE_FRONTEND_URL`, `NODE_CORS_ORIGIN`. Localhost defaults are provided. `NODE_FRONTEND_URL` and `NODE_CORS_ORIGIN` are required in production only.
- `rateLimitConfig` (`rate-limit`): the shared window `NODE_RATE_LIMIT_WINDOW_MS` (default `MINUTE_MS`, min 1) and the `limits` Redis settings. The Redis URL and password are `sensitive`, and the prefix defaults to `rate-limit`.
- `uploadConfig` (`uploads`): max upload bytes, the staging path (default `<tmpdir>/node-api-uploads`), and the pending image and thumbnail URLs.
- `responseCacheConfig` (`response-cache`): the dev TTL max (`NODE_REDIS_CACHE_DEV_TTL_MAX`, min 0) and the max cached bytes (`NODE_REDIS_CACHE_MAX_BYTES`).
- `idempotencyConfig` (`idempotency`): `NODE_IDEMPOTENCY_RETENTION_HOURS` (min 1).
- `sseConfig` (`sse`): per-process caps `NODE_SSE_MAX_STREAMS_PER_USER` (default 12) and `NODE_SSE_MAX_STREAMS` (default 2000). Opens past either cap are refused.
- `rateLimitBudgetConfig(name, budgets)`: builds a config slice from a `RateLimitBudget[]`. Each budget becomes an `int` field keyed by `budget.environmentVariable`, with `defaultMax` as the default and min 1.

## Relationships
- Uses `defineConfig` from `src/infrastructure/config/define.ts` and the `csv`/`int`/`text` field builders from `src/infrastructure/config/fields.ts`.
- Imports `MINUTE_MS` from `src/domain-primitives/time.ts` for the default rate-limit window.
- `rateLimitBudgetConfig` consumes `RateLimitBudget` data. Per its doc comment, that data comes from the module manifest or from `INFRASTRUCTURE_RATE_LIMITS`.
- The listed HTTP neighbors (`src/infrastructure/http/middlewares/rate-limit.ts`, `cache.ts`, `idempotency-model.ts`, `upload.ts`, `src/infrastructure/http/sse.ts`, `uploads.ts`, `origins.ts`, `frontend-link.ts`) and `src/infrastructure/adapters/limits-redis.ts` are the natural consumers of these slices, since their settings match. The file's content does not show how they import them.

## Notes
- `NODE_FRONTEND_URL` keeps a localhost default for developers, but in production the required check reads the raw variable, so the default does not satisfy it. If it were unset, reset, verify, delete and email-change links and the OAuth landing page would point at `localhost`.
- SSE caps are counted per process, not globally. A held stream is never counted by the request limiter, which is why separate caps exist. The default of 12 per user is about six tabs, at two streams per tab (bell + dashboard).
- Per-budget rate-limit values are not declared here. Only the shared window and Redis settings are static.
