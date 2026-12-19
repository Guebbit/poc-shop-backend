---
source: src/infrastructure/http/middlewares/rate-limit.ts
source_sha256: f2499c5a3bb6b69e8d2897505935942b186ae10e6e970f553fa9be7d40b4bc44
<<<<<<< HEAD
context_sha256: e2d42c3196739adf682a47d3e47f55217816d0b79c711a59949840df913e24b3
generated_at: 2026-12-14T11:03:47.530686+00:00
=======
context_sha256: f7fb717b6706e247670625de7ae41a9bb19c84b638f18652d45ee7f5f1544eb2
generated_at: 2026-12-19T06:13:34.546208+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/rate-limit.ts

## Purpose
<<<<<<< HEAD
Holds the shared rate-limiting machinery for the HTTP layer, plus the three budgets no feature module owns: the global burst brake, the api-key budget, and the image-upload budget. Every module's own `rate-limits.ts` budget is built through the same factory, `buildRateLimiter`. Refusals are answered through the shared error envelope instead of express-rate-limit's plain-text body.

## Key elements
- `rateLimiter`, `apiKeyLimiter`, `uploadLimiter` — the three limiters this file owns, as described in the module header. Their definitions fall in the part of the file not shown here.
- `DEFAULT_RATE_LIMIT_MAX`, `DEFAULT_UPLOAD_RATE_LIMIT_MAX`, `DEFAULT_API_KEY_RATE_LIMIT_MAX` — default ceilings, read from `infrastructureRateLimitData` in `./rate-limits.generated`.
  - The global default is used when `NODE_RATE_LIMIT_MAX` is unset.
  - The upload budget is per uploader (api key, else account, else address block).
  - The api-key budget is per credential.
- `buildRateLimiter(budget)` — turns a `RateLimitBudget` into an express-rate-limit middleware. It sets:
  - the store, from `rateLimitStore(namespace, escalation?)`;
  - the window, from `budgetWindowMs`;
  - the limit, from `budgetLimit`;
  - `skipSuccessfulRequests` (default `false`);
  - an optional custom `keyGenerator`;
  - the refusal handler `refuseRateLimited`;
  - `limiterLogger`.
  Library headers are turned off.
- `refuseRateLimited(budget, handChargedSeconds?)` — builds the 429 handler. It does four things:
  - appends the budget's headers;
  - computes the retry wait;
  - calls `recordBudgetRefusal`;
  - answers through `refuseAntibot('rate-limit', …, 429, generateRateLimited(...))`, with `details.policy` set to the budget namespace.
- `recordBudgetRefusal(budget, context, metadata, repeat)` — always increments `rateLimitRefusalsTotal` for the budget. It records an audit (`SECURITY_RATE_LIMIT_HIT`, outcome `failure`) only if the budget is `audited`. A `repeat` refusal writes only the audit line (`recordAuditLine`), not the stored row (`recordAudit`).
- `announceBudget` (internal) — appends `RateLimit-Policy` and `RateLimit` header items, one per budget the request passed, in IETF-draft syntax.
- `budgetWindowMs`, `secondsUntil`, `infoSlotOf` (internal) — window resolution (a budget's own ms, or the shared `NODE_RATE_LIMIT_WINDOW_MS`), the wait rounded up to at least 1 second, and the per-budget request property that holds the limiter's info (default `rateLimit:<namespace>`).
- `budgetLimit` / `limitReaders` (internal) — read a budget's limit from its environment variable at call time, with one config reader cached per namespace.
- `limiterLogger` (internal) — sends express-rate-limit's configuration warnings and errors to the app logger.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit-store.ts` supplies the Redis-or-memory store; per the header it falls back to in-memory counting on a store error.
- `src/infrastructure/http/config.ts` supplies `rateLimitConfig` (shared window) and `rateLimitBudgetConfig` (per-budget limit variable).
- `scripts/docs/generate-rate-limit-budgets.ts` is related as a docs generator for the budget data.
- `src/infrastructure/observability/audit.ts` and `src/infrastructure/observability/metrics-rate-limit.ts` receive audit records and refusal counts.
- `src/infrastructure/http/middlewares/antibot-log.ts` (`refuseAntibot`) logs and sends the 429 response.
- `src/infrastructure/http/response.ts` supplies `generateRateLimited` and `rateLimitItem`. `src/infrastructure/http/request.ts` supplies `callerContextOf`.
- `src/infrastructure/adapters/logger.ts` receives the library's warnings.
- `src/infrastructure/persistence/normalize-email.ts` is imported, but its use is in the part of the file not shown here.
- `src/app/security.ts` mounts these limiters. Per a comment, it does so before `installRequestContext` mounts the request logger.
- The `docs/understand/defences/denial-of-service.md`, `docs/understand/defences/files-and-uploads.md` and `docs/understand/defences/infrastructure.md` pages document the budgets.

## Notes
- `audited` is set per budget:
  - `true` stores a row for every refusal.
  - `'first'` stores a row for the first refusal of a key in a window and only a line after that. This is not guaranteed: during a store outage each process counts alone, and a lost Redis reply can skip the number.
  - `false` leaves no row. The global brake is this case.
- The log line and the metric are always recorded.
- The `RateLimit` headers are written by this file, not by express-rate-limit. The library's `draft-8` writer adds `pk`, a truncated unsalted hash of the caller's key, and `pk` identifies the caller.
- Refusals go through `refuseAntibot` because the limiters are mounted before the request logger. Without it, a 429 would leave no trace, and the global brake would have none at all.
- A budget a service charges by hand has no limiter info. Its caller passes the wait in seconds, and the window defaults to the shared one.
- The upload budget leaves `skipSuccessfulRequests` off because the cost is CPU (`worker.image.digest`), and a well-formed upload is the expensive case.
=======
Holds the shared rate-limiting machinery and the three budgets that no single module owns: the global burst brake, the api-key budget (keyed by credential) and the image-upload budget (shared by every module whose routes accept uploads). It also exports `buildRateLimiter`, the factory that every module's own `rate-limits.ts` budget goes through. Refusals are answered through the shared error envelope instead of express-rate-limit's plain-text body.

## Key elements
- `DEFAULT_RATE_LIMIT_MAX`, `DEFAULT_UPLOAD_RATE_LIMIT_MAX`, `DEFAULT_API_KEY_RATE_LIMIT_MAX`: default ceilings, read from `infrastructureRateLimitData` (`./rate-limits.generated`). The global default applies when `NODE_RATE_LIMIT_MAX` is unset.
- `recordBudgetRefusal(budget, context, metadata, repeat)`: increments `rateLimitRefusalsTotal` for the budget's namespace. If the budget is `audited`, it also records a `SECURITY_RATE_LIMIT_HIT` audit event. A `repeat` refusal writes only an audit line (`recordAuditLine`), not a stored row (`recordAudit`).
- `refuseRateLimited(budget, handChargedSeconds?)`: returns the Express handler that answers a spent budget.
  - It writes the `RateLimit-Policy` and `RateLimit` headers.
  - It computes the wait, either from the limiter's info or from the seconds a hand-charged caller passes.
  - It records the refusal.
  - It responds 429 via `refuseAntibot('rate-limit', …)` with `generateRateLimited(...)`. The error details carry `policy: <namespace>`.
- `buildRateLimiter(budget)`: turns a `RateLimitBudget` into an express-rate-limit middleware. It uses `rateLimitStore(namespace, escalation)` as the store and `budgetWindowMs` for the window. The library's own headers are off, `refuseRateLimited` is the handler, `limiterLogger` is the library's logger, the limit comes from `budgetLimit`, and `skipSuccessfulRequests` defaults to false. A budget's `keyGenerator` is passed through when it has one.
- Internal helpers:
  - `budgetWindowMs` resolves a `'shared'` window to `NODE_RATE_LIMIT_WINDOW_MS`.
  - `secondsUntil` rounds the reset time up to whole seconds, with a minimum of 1.
  - `infoSlotOf` names the request property that holds a budget's `RateLimitInfo`. It defaults to `rateLimit:<namespace>`.
  - `announceBudget` appends the IETF-draft-style header entries.
  - `budgetLimit` reads the budget's environment variable through a per-namespace cache of `rateLimitBudgetConfig` readers (`limitReaders`).
- The module header names `rateLimiter`, `apiKeyLimiter` and `uploadLimiter` as this file's exports. Their definitions are beyond the part of the file shown here.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit-store.ts`: supplies the Redis-or-memory store. Per the file header, it falls back to counting in memory on a store error.
- `src/infrastructure/http/middlewares/antibot-log.ts`: `refuseAntibot` sends the 429 response and records every refusal, including the global brake's.
- `src/infrastructure/http/config.ts`: provides `rateLimitConfig()` (shared window) and `rateLimitBudgetConfig()` (per-budget limit).
- `src/infrastructure/http/request.ts`: `callerContextOf` supplies the caller context for auditing.
- `src/infrastructure/http/response.ts`: `generateRateLimited` builds the error envelope and `rateLimitItem` formats the `RateLimit` header item.
- `src/infrastructure/observability/audit.ts` and `src/infrastructure/observability/metrics-rate-limit.ts`: receive the audit events and the refusal counter.
- `src/infrastructure/adapters/logger.ts`: the sink for express-rate-limit's configuration warnings.
- `src/infrastructure/persistence/normalize-email.ts` and `src/infrastructure/security/pseudonymise.ts`: imported here. The visible part of the file doesn't show how they are used.
- `src/app/security.ts`: mounts these limiters (`installSecurity`), ahead of the request logger.
- `scripts/docs/generate-rate-limit-budgets.ts` and `src/modules/account/mail-budget.ts`: graph neighbors. The visible part of the file doesn't show how it interacts with either.

## Notes
- The limiters run before `installRequestContext` mounts the request logger. A 429 would otherwise leave no trace, so `refuseAntibot` records every refusal.
- `RateLimit` and `RateLimit-Policy` are written by this file on purpose. express-rate-limit's `draft-8` writer adds a `pk` value, a truncated unsalted hash of the caller's key, and `pk` identifies the caller.
- `audited` has three modes:
  - `true`: a stored row for every refusal.
  - `'first'`: a row for the first refusal of a key per window, and lines after that. This is not guaranteed. In an outage each process counts alone, and a lost Redis reply can skip the number, so a window may have lines and no row.
  - `false`: no row, which is the global brake's setting. The metric and the line are always there.
- Upload limits are deliberately not set to `skipSuccessfulRequests`. A well-formed upload is the CPU-expensive case, not a rejected one.
- The comments say express-rate-limit's `logger` option shipped in version 8.5.0. It reports an `X-Forwarded-For` header arriving while `trust proxy` is off, which makes every caller share one bucket.
>>>>>>> core
