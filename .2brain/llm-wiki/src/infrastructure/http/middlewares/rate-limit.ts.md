---
source: src/infrastructure/http/middlewares/rate-limit.ts
source_sha256: f2499c5a3bb6b69e8d2897505935942b186ae10e6e970f553fa9be7d40b4bc44
context_sha256: f7fb717b6706e247670625de7ae41a9bb19c84b638f18652d45ee7f5f1544eb2
generated_at: 2026-12-19T11:01:38.163041+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/http/middlewares/rate-limit.ts

## Purpose
Holds the shared rate-limiting machinery and the three budgets that no single module owns: the global burst brake, the api-key budget (keyed by credential), and the image-upload budget (shared by every module whose routes accept an image upload). Every module's own `rate-limits.ts` budget is also built through the same factory, `buildRateLimiter`. Limiters are backed by one Redis-or-memory store. A refusal is answered with the shared error envelope instead of express-rate-limit's plain-text body.

## Key elements
- `DEFAULT_RATE_LIMIT_MAX`, `DEFAULT_UPLOAD_RATE_LIMIT_MAX`, `DEFAULT_API_KEY_RATE_LIMIT_MAX`: default ceilings, read from `infrastructureRateLimitData` (`./rate-limits.generated`). The global default applies when `NODE_RATE_LIMIT_MAX` is unset.
- `recordBudgetRefusal(budget, context, metadata, repeat)`: increments `rateLimitRefusalsTotal` for the budget's namespace. If the budget is `audited`, it also records a `SECURITY_RATE_LIMIT_HIT` failure audit. A `repeat` refusal writes only an audit line (`recordAuditLine`). A first refusal writes the stored row (`recordAudit`).
- `refuseRateLimited(budget, handChargedSeconds?)`: returns the Express handler that answers a spent budget.
  - It appends the budget's `RateLimit-Policy` and `RateLimit` headers.
  - It computes the wait from the limiter's info, or from `handChargedSeconds` (default 1) for budgets charged by hand.
  - It records the refusal.
  - It responds 429 through `refuseAntibot('rate-limit', …)` with `generateRateLimited(...)`. Error details carry `policy: <namespace>`.
- `buildRateLimiter(budget)`: turns a `RateLimitBudget` into an express-rate-limit middleware. The built limiter has these properties:
  - Its store comes from `rateLimitStore(namespace, escalation?)`.
  - Its window comes from `budgetWindowMs`.
  - Its limit comes from `budgetLimit`.
  - `standardHeaders` and `legacyHeaders` are off.
  - Its handler is `refuseRateLimited`.
  - `skipSuccessfulRequests` defaults to false.
  - A budget's custom `keyGenerator` is applied if it has one.
- Internal helpers:
  - `budgetWindowMs` resolves `'shared'` to `NODE_RATE_LIMIT_WINDOW_MS`.
  - `secondsUntil` gives whole seconds to reset, with a minimum of 1.
  - `infoSlotOf` names the request property that holds a budget's limiter info. It uses `requestPropertyName`, else `rateLimit:<namespace>`.
  - `announceBudget` writes the IETF-draft headers.
  - `budgetLimit` reads the budget's env variable through a per-namespace cached reader (`limitReaders`).
  - `limiterLogger` routes express-rate-limit's config warnings and errors to the app logger.

The file's imports also include `isIPv4`, `ipKeyGenerator`, and `normalizeEmail`. The part of the file shown here doesn't use them, so the `rateLimiter`, `apiKeyLimiter` and `uploadLimiter` definitions are not visible in this excerpt.

## Relationships
- `rate-limit-store.ts`: supplies the store for each limiter. It falls back to in-memory counting on a store error.
- `src/infrastructure/http/config.ts`: provides `rateLimitConfig()` (shared window) and `rateLimitBudgetConfig()` (per-budget limit variable).
- `src/infrastructure/observability/audit.ts`: provides `recordAudit`, `recordAuditLine` and `coreAuditActions`, used for refusal audits.
- `src/infrastructure/observability/metrics-rate-limit.ts`: provides the `rateLimitRefusalsTotal` counter.
- `antibot-log.ts`: `refuseAntibot` sends the 429 response and logs it.
- `src/infrastructure/http/response.ts`: provides `generateRateLimited` and `rateLimitItem`, which formats the `RateLimit` header item.
- `src/infrastructure/http/request.ts`: `callerContextOf` builds the caller context for audits.
- `src/infrastructure/adapters/logger.ts`: receives the library's configuration warnings.
- `src/infrastructure/persistence/normalize-email.ts` and `src/infrastructure/security/pseudonymise.ts`: imported, but their use is not visible in the shown portion.

The other listed neighbors (`scripts/docs/generate-rate-limit-budgets.ts`, `src/app/config.ts`, `src/app/security.ts`, `src/kernel/middlewares/authorizations.ts`, `src/modules/account/mail-budget.ts`) have no visible interaction in the shown portion. A comment says `installSecurity` mounts these limiters before `installRequestContext` mounts the request logger.

## Notes
- Headers are written by this file, not by express-rate-limit. The library's `draft-8` writer always adds `pk`, a truncated unsalted hash of the caller's key, and `pk` identifies the caller. Stacked limiters each append their own item, so none overwrites another.
- The `audited` option has three modes:
  - `true` stores a row for every refusal.
  - `'first'` stores a row for the first refusal of a key per window and a line for the rest (`used > limit + 1`). It is not guaranteed: during a store outage each process counts alone, and a lost Redis reply can skip the number. The audit line and the metric are always recorded.
  - `false` leaves no row. The global brake uses it.
- The refusal handler logs every 429 itself. Limiters mount before the request logger, so a 429 would otherwise leave no trace.
- The upload budget keeps `skipSuccessfulRequests` off on purpose, because a well-formed upload is the CPU-expensive case.
- Limits are read at call time, so an environment change after the reader was built is honoured.
