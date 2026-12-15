---
source: src/modules/invoicing/rate-limits.ts
source_sha256: f112f259982d73c3199ac880cc63e5afc7b9270848470f6ea1118a083f19ea93
context_sha256: f8a4e02c262fb39ac82cae53e4b50c5e16ec1975e3ae5e22b97c881ef2e83f83
generated_at: 2026-12-14T12:47:34.956079+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/invoicing/rate-limits.ts

## Purpose
Defines the invoicing module's rate-limit budget and the Express middleware built from it. A single budget covers both `GET /orders/:id/invoice` and `GET /orders/:id/credit-notes/:creditNoteId`, because both spawn the same Chromium launch (`renderHtmlToPdf`), which costs CPU and memory beyond a normal request handler.

## Key elements
- `INVOICING_RENDER_BUDGET` (not exported): a `RateLimitBudget` made by spreading `invoicingRateLimitData.invoicingRender` (from `./rate-limits.generated`) together with `ACCOUNT_KEYING`. It limits renders per window, per account. The comment says it is sized well above one legitimate session's download-view-redownload burst and well below the global brake.
- `invoicingLimiter`: a `RequestHandler` made with `buildRateLimiter(INVOICING_RENDER_BUDGET)`. It is the middleware for both download routes.
- `invoicingRateLimits`: a `readonly RateLimitBudget[]` that holds the module's declared budgets. It currently holds only `INVOICING_RENDER_BUDGET`.

## Relationships
- `src/infrastructure/http/middlewares/rate-limit.ts`: provides `buildRateLimiter` and `ACCOUNT_KEYING`. It is the shared factory that turns budget data into middleware for every module.
- `src/types/rate-limit-budget.ts` / `src/types/index.ts`: the `RateLimitBudget` type, imported from `@types`.
- `src/modules/invoicing/module.ts`: lists `invoicingRateLimits` in its `rateLimits` declaration.
- `src/modules/invoicing/routes.ts`: the file header says `invoicingLimiter` is applied to the two download routes. The routes file itself is not shown here.

## Notes
- The limit values are not in this file. They are imported from a generated sibling module (`./rate-limits.generated`).
- The budget is keyed per account (`ACCOUNT_KEYING`), not per IP.
- Documentation: `docs/understand/security.md#the-rate-limit-budgets`.
