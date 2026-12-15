---
source: src/modules/cart/rate-limits.ts
source_sha256: 1757e06eee5e1794ddce68bf12401f5abeb9c9ece08313e910dd64d42ff0bb3a
context_sha256: 4d02bc0ed61c2fde8a7d69bd3e73087e4eedae02db363aa72c6f8a7e80c53e5a
generated_at: 2026-12-14T12:19:53.516434+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/rate-limits.ts

## Purpose
Defines the cart module's own rate-limit budgets and turns them into Express middleware. One budget guards `POST /cart/checkout`, the other guards `POST /cart/merge`. Both are keyed per account, and both are built by the shared `buildRateLimiter` factory that every module's budgets use.

## Key elements
- `checkoutLimiter` (`RequestHandler`): middleware for `POST /cart/checkout`, built from `CHECKOUT_BUDGET`.
- `mergeLimiter` (`RequestHandler`): middleware for `POST /cart/merge`, built from `MERGE_BUDGET`.
- `cartRateLimits` (`readonly RateLimitBudget[]`): the budgets `[CHECKOUT_BUDGET, MERGE_BUDGET]`, which `./module.ts` lists under its `rateLimits`.
- `CHECKOUT_BUDGET` and `MERGE_BUDGET` (not exported): each spreads its numbers from the generated data (`cartRateLimitData.checkout` and `cartRateLimitData.cartMerge`) and then spreads `ACCOUNT_KEYING`.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts`: supplies `buildRateLimiter` and `ACCOUNT_KEYING`.
- `src/types/index.ts` and `src/types/rate-limit-budget.ts`: supply the `RateLimitBudget` type, imported from `@types`.
- `src/modules/cart/module.ts`: declares `cartRateLimits` as its `rateLimits`.
- `src/modules/cart/routes.ts`: presumably attaches `checkoutLimiter` and `mergeLimiter` to their routes.
- `src/modules/cart/openapi.yaml`: documents the cart endpoints.
- `src/modules/cart/tests/unit/rate-limits.test.ts`: unit tests for this file.

## Notes
- The numeric budget values come from `./rate-limits.generated` (`cartRateLimitData`), including the merge size. To change a limit, edit that generated data, not this file. This file only attaches the keying.
- Both budgets are keyed on the account rather than the IP address. The merge route is signed in, so an IP key would reset per address for a stolen session.
- Every checkout attempt counts toward its budget, whether it was refused or placed.
- Every merge request counts toward its budget, replays included.
- Checkout is limited because each successful one holds stock, writes an order, burns an order number, mails the buyer and clears the products cache.
- Merge needs its own budget because the global brake counts a merge as one request, however many lines it carries.
- See `docs/understand/security.md#the-rate-limit-budgets` and `docs/modules/cart.md#merging-a-guest-cart`.
