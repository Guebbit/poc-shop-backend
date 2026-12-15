---
source: src/modules/orders/rate-limits.ts
source_sha256: 190cc61586dc87f21f0bc794d58a90cdc17dda6a828930760ec2093894d4e625
context_sha256: 43c575908520aee73c432ddc911c5539ac684a2f39775ce121ce03b37328ab25
generated_at: 2026-12-14T13:23:33.585318+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/rate-limits.ts

## Purpose
Defines the orders module's own rate-limit budgets and turns them into Express middleware. It covers the order export route (`GET /orders/export`) and the timeline note route (`POST /orders/:id/timeline/notes`). It uses the shared `buildRateLimiter` factory, which every other module's budgets also use.

## Key elements
- `ordersExportLimiter` (`RequestHandler`): middleware for the export route. It is built from `ORDERS_EXPORT_BUDGET`.
- `ordersNoteLimiter` (`RequestHandler`): middleware for the staff-note route. It is built from `ORDERS_NOTE_BUDGET`.
- `ordersRateLimits` (`readonly RateLimitBudget[]`): the module's declared budgets, `[ORDERS_EXPORT_BUDGET, ORDERS_NOTE_BUDGET]`. This is the list `./module.ts` exposes as `rateLimits`.
- `ORDERS_EXPORT_BUDGET` and `ORDERS_NOTE_BUDGET` (not exported): each spreads its data entry from `ordersRateLimitData` (`ordersExport` or `ordersNote`, imported from `./rate-limits.generated`) and then `ACCOUNT_KEYING`.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts` supplies `buildRateLimiter`, which builds the middleware, and `ACCOUNT_KEYING`, which applies per-account keying.
- `src/types/rate-limit-budget.ts` defines the `RateLimitBudget` type. It is imported here as `@types`, which is presumably re-exported through `src/types/index.ts`.
- `src/modules/orders/module.ts` declares `ordersRateLimits` as the module's `rateLimits`.
- `src/modules/orders/routes.ts` is where the two limiters would be attached to the export and note routes.

## Notes
- The numeric limits are not in this file. They come from the generated `./rate-limits.generated` data, so edit the source of that file rather than this one.
- Limits are keyed per account, not per IP.
- The doc comments give the rationale. An export scans up to `NODE_ORDER_EXPORT_MAX_ROWS` orders through a cursor, so it is a long read rather than a burst. A staff note is a long-lived row that can be handed to the buyer on request.
- More background is in `docs/understand/security.md#the-rate-limit-budgets`.
