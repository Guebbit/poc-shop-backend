---
source: src/modules/returns/rate-limits.ts
source_sha256: eeaf989684017fc61aaa484228b1f0bd8c69ec6b8d347eb5eb9357d17bc7ec12
context_sha256: 567b4f99de9808934a0c793b88a8f7d55d0b1f378d2cd695bb023ab9506f0524
generated_at: 2026-12-14T14:02:32.414061+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/returns/rate-limits.ts

## Purpose
Defines the Returns module's rate-limit budget and turns it into Express middleware for `POST /returns`. The budget is plain data (`RateLimitBudget`) built into middleware by `buildRateLimiter`, the same factory every other module's budgets use. Each opened return costs staff a row to read and costs the shop a mail to send. The limit is therefore set well above a real customer's handful of returns and well below the global brake.

## Key elements
- `RETURNS_WRITE_BUDGET` (private): a `RateLimitBudget` built by spreading `returnsRateLimitData.returnsWrite` (from `./rate-limits.generated`) and then `ACCOUNT_KEYING`. It limits returns opened per window, per account.
- `returnsWriteLimiter`: a `RequestHandler` made by `buildRateLimiter(RETURNS_WRITE_BUDGET)`. It is the middleware for `POST /returns`.
- `returnsRateLimits`: a `readonly RateLimitBudget[]` that contains only `RETURNS_WRITE_BUDGET`. It is the list of this module's declared budgets.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts`: supplies `buildRateLimiter` and `ACCOUNT_KEYING`.
- `src/types/rate-limit-budget.ts`: defines the `RateLimitBudget` type, which is imported through `@types` (`src/types/index.ts`).
- `src/modules/returns/module.ts`: lists `returnsRateLimits` in its `rateLimits` declaration.
- `src/modules/returns/routes.ts`: the `POST /returns` route is where `returnsWriteLimiter` applies. The file describes this link but does not import the route.

## Notes
- The numeric limits (window and max) are not in this file. They come from `./rate-limits.generated`, so edit that source rather than this file to change them.
- The same `RETURNS_WRITE_BUDGET` object feeds both the limiter and the exported list, so the middleware and the declared budget cannot drift apart.
- Further background is in `docs/understand/security.md#the-rate-limit-budgets`.
