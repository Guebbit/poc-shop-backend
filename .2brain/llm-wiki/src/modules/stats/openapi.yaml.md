---
source: src/modules/stats/openapi.yaml
generated_at: 2026-12-14T14:18:46.078671+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stats/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (v0.1.0, "stats — module contract") for the stats module. It defines the staff-only, read-only sales dashboard endpoints under `/stats/*`. The figures are computed on demand from the modules that own the underlying data. The module is tagged `Stats` (family "Running the shop").

## Key elements
All operations are `GET`, require `bearerAuth` with the `read:Stats` scope, and are marked `x-cache: private-no-cache`.

- `/stats/sales` (`getSalesStats`): headline totals, the previous equal-length period, and per-currency buckets by day, week (Monday) or month. Parameters: `from`, `to`, plus the shared interval parameter `StatsIntervalParam`.
- `/stats/products` (`getProductStats`): top products by net sales, with units ordered, units reversed, net units and net sales. Has a `limit` query parameter (integer, 1–100, default 10).
- `/stats/products/{productId}` (`getProductSalesSeries`): one product's ordered and reversed units per bucket, plus its frozen title. Takes `productId` (shared `Id` schema), `from`, `to` and `StatsIntervalParam`. It also has a `404` response.
- `/stats/categories` (`getCategoryStats`): net sales and units per category.
- `/stats/payments` (`getPaymentMixStats`): count and amount of `succeeded` payments by method and provider.
- `/stats/operations` (`getOperationsStats`): cancellation rate (cohort), return rate and refund rate.
- `/stats/customers` (`getCustomerStats`): new versus returning paying customers.
- `/stats/pipeline` (`getPipelineStats`): a current snapshot of bank transfers awaiting money and paid orders not yet shipped. It takes no parameters and has no `422`.
- Reusable parameters: `StatsFromParam` and `StatsToParam` (required, shop-local calendar days, `format: date`), and `StatsIntervalParam`, which is referenced by the sales and product-series operations.
- Response schemas referenced from `components/schemas`: `SalesStats`, `ProductStats`, `ProductSeries`, `CategoryStats`, `PaymentMix`, `OperationsStats`, `CustomerStats`, `PipelineStats`.

## Relationships
- `src/modules/stats/authorization.yaml`: the `read:Stats` scope required by every operation here is presumably declared in that file. Its content is not shown, so this is not confirmed.
- `src/modules/stats/module.ts`: the module implementation that presumably serves these operations. Its content is not shown, so this is not confirmed.
- The file also references a shared root contract (`../../../shared/contracts/openapi.root.yaml`) via relative `$ref` for the `Unauthorized`, `Forbidden`, `ValidationError` and `NotFound` responses and the `Id` schema.

## Notes
- Money is net of VAT unless stated otherwise, grouped by currency and never converted.
- A sale is dated by `paidAt` and a reversal by the credit note's `issuedAt`. Days use the shop timezone (`NODE_SHOP_TIMEZONE`), so bucket edges fall at shop-local midnight.
- `from` and `to` are both inclusive. The sales range is capped at 731 days or 400 buckets.
- Product and category stats read order lines as they were frozen. Deleted orders drop out, and a product in several categories counts in each, so category rows do not sum to the total.
- Customer matching uses the account only, never the email, because all erased accounts share one placeholder address.
- `/stats/sales` is explicitly never cached because it is the shop's money.
