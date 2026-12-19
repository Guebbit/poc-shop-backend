---
source: src/modules/cart/rate-limits.ts
source_sha256: 1757e06eee5e1794ddce68bf12401f5abeb9c9ece08313e910dd64d42ff0bb3a
context_sha256: 3ff8d23e2204d503402b4c7dbe0c95ec3fe062b5ec1ef0672833f8c2193c55b9
generated_at: 2026-12-19T11:23:36.630374+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/rate-limits.ts

## Purpose
Defines the cart module's own rate-limit budgets and turns them into Express middleware. There is one budget for `POST /cart/checkout` and one for `POST /cart/merge`. Both budgets are keyed per account, and the limiter is built by the shared `buildRateLimiter` factory that every module's budgets go through.

## Key elements
- `CHECKOUT_BUDGET` (private): a `RateLimitBudget` made from `cartRateLimitData.checkout` plus `ACCOUNT_KEYING`. It limits checkout attempts per window, per account. Every attempt counts, whether refused or placed.
- `checkoutLimiter`: a `RequestHandler` built from `CHECKOUT_BUDGET`, for `POST /cart/checkout`.
- `MERGE_BUDGET` (private): a `RateLimitBudget` made from `cartRateLimitData.cartMerge` plus `ACCOUNT_KEYING`. It limits merges per window, per account. Every request counts, replays included.
- `mergeLimiter`: a `RequestHandler` built from `MERGE_BUDGET`, for `POST /cart/merge`.
- `cartRateLimits`: a `readonly RateLimitBudget[]` holding both budgets, for declaration on the module.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts`: supplies `buildRateLimiter` (budget to middleware) and `ACCOUNT_KEYING` (the per-account key settings spread into each budget).
- `src/types/rate-limit-budget.ts` / `src/types/index.ts`: supply the `RateLimitBudget` type, imported from `@types`.
- `src/modules/cart/module.ts`: lists `cartRateLimits` as the module's `rateLimits`.
- `src/modules/cart/routes.ts`: the routes use `checkoutLimiter` and `mergeLimiter`.
- `src/modules/cart/tests/unit/rate-limits.test.ts`: unit tests for this file.

## Notes
- The window and limit values are not defined in this file. They come from `cartRateLimitData` (keys `checkout` and `cartMerge`), imported from `./rate-limits.generated`. `ACCOUNT_KEYING` is spread after the data.
- Both budgets are keyed on the account, not the IP address. The merge route requires sign-in, and an address key would reset per IP for a stolen session.
- The merge budget exists because the global brake counts a merge as one request however many lines it carries.
- Related docs: `docs/understand/security.md#the-rate-limit-budgets` and `docs/modules/cart.md#merging-a-guest-cart`.
