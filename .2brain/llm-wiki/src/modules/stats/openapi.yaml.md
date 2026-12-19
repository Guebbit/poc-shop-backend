---
source: src/modules/stats/openapi.yaml
source_sha256: e80486761076c7dd60b10f135a4391562907bd4e24a31411e88f629350e69437
context_sha256: 9afec59e71346be7becf27c983dbb3659122cf1bb44ce18aea2e9cbba4fef1d3
generated_at: 2026-12-19T12:13:12.892052+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stats/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (v0.1.0, "stats — module contract") for the Stats module. It describes seven read-only, staff-only endpoints that feed the sales dashboard. Figures are computed on demand from the modules that own the underlying data. All operations are tagged `Stats`, which belongs to the `Running the shop` family (`x-family`).

## Key elements
All operations are `GET`, require `bearerAuth` with scope `read:Stats`, and carry `x-cache: private-no-cache`.

- `/stats/sales` (`getSalesStats`): headline totals, the same totals for the equal-length prior period, and per-currency buckets by day, week (Monday) or month. Takes `from`, `to` and `StatsIntervalParam`.
- `/stats/products` (`getProductStats`): top products by net sales, with units ordered, units reversed, net units and net sales. Takes `from`, `to` and `limit` (1–100, default 10).
- `/stats/products/{productId}` (`getProductSalesSeries`): units ordered and reversed per bucket for one product, plus the title as the orders froze it. Also takes `from`, `to` and `StatsIntervalParam`, and can return 404.
- `/stats/categories` (`getCategoryStats`): net sales and units per category.
- `/stats/payments` (`getPaymentMixStats`): count and amount of `succeeded` payments by method and provider.
- `/stats/operations` (`getOperationsStats`): cancellation rate (cohort), return rate and refund rate.
- `/stats/customers` (`getCustomerStats`): new vs. returning paying customers.
- `/stats/pipeline` (`getPipelineStats`): a snapshot of bank transfers awaiting money and paid orders not yet shipped. It takes no period parameters.
- Shared query parameters, defined under `components.parameters`: `StatsFromParam` and `StatsToParam` (required, `date` format, shop-local calendar days), and `StatsIntervalParam`.
- Response schemas: `SalesStats`, `ProductStats`, `ProductSeries`, `CategoryStats`, `PaymentMix`, `OperationsStats`, `CustomerStats`, `PipelineStats`. Their definitions fall outside the portion of the file I could see.

## Relationships
- `shared/contracts/openapi.root.yaml`: supplies the shared error responses (`Unauthorized`, `Forbidden`, `ValidationError`, `NotFound`) and the `Id` schema used for `productId`. They are referenced by relative path (`../../../shared/contracts/...`).
- `src/modules/stats/authorization.yaml`: the `read:Stats` scope and `bearerAuth` used here presumably correspond to this file. Its content wasn't shown, so that link isn't confirmed.
- `src/modules/shop-tasks/openapi.yaml`: no interaction is visible in the shown content.

## Notes
- Money is grouped by currency and never converted. Figures are net of VAT unless stated otherwise. The pipeline amount and the refund rate include VAT.
- Sales are dated by `paidAt` and reversals by the credit note's `issuedAt`. Days follow the shop timezone (`NODE_SHOP_TIMEZONE`), so bucket edges fall at shop-local midnight.
- `from` and `to` are both inclusive. The sales range is capped at 731 days or 400 buckets.
- Product and category stats read order lines as frozen at order time, so deleted orders drop out. A product in several categories counts in each, so category rows don't sum to the total.
- Customers are matched by account, never by email, because erased accounts share one placeholder address.
- `/stats/pipeline` is the only endpoint without a 422 response, since it takes no parameters.
