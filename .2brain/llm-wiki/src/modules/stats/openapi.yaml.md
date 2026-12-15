---
source: src/modules/stats/openapi.yaml
generated_at: 2026-12-15T06:31:11.019540+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stats/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (v0.1.0) for the `stats` module. It describes the read-only, staff-facing sales and operations reporting endpoints that feed the staff dashboard. Figures are computed on demand from the modules that own the underlying data.

## Key elements
- **Tag `Stats`** (`x-family: Running the shop`): groups all operations.
- **Endpoints**, all `GET`, all `x-cache: private-no-cache`, all secured with `bearerAuth` and scope `read:Stats`:
  - `/stats/sales` (`getSalesStats`): headline totals, the same totals for the equal-length prior period, and per-currency buckets by day, week (Monday) or month.
  - `/stats/products` (`getProductStats`): top products by net sales, with ordered, reversed and net units and net sales. Has a `limit` query parameter (1–100, default 10).
  - `/stats/products/{productId}` (`getProductSalesSeries`): one product's ordered and reversed units per bucket, plus its frozen title. Also returns 404.
  - `/stats/categories` (`getCategoryStats`): net sales and units per category.
  - `/stats/payments` (`getPaymentMixStats`): succeeded payments by method and provider, with count and amount.
  - `/stats/operations` (`getOperationsStats`): cancellation, return and refund rates.
  - `/stats/customers` (`getCustomerStats`): new vs. returning paying customers.
  - `/stats/pipeline` (`getPipelineStats`): a snapshot, not a period. It covers bank transfers awaiting money and paid orders not yet shipped. It takes no parameters.
- **Shared parameters** under `components.parameters`: `StatsFromParam`, `StatsToParam` (required shop-local calendar days, inclusive), and `StatsIntervalParam` (used by the sales and product-series endpoints).
- **Response schemas** referenced from `components/schemas`: `SalesStats`, `ProductStats`, `ProductSeries`, `CategoryStats`, `PaymentMix`, `OperationsStats`, `CustomerStats`, `PipelineStats`. Their definitions are not shown in the visible part of the file.

## Relationships
- **`src/modules/stats/authorization.yaml`**: the `read:Stats` scope used in every operation's `security` block relates to this file. The file does not visibly define the scope itself.
- **`src/modules/stats/module.ts`**: the module implementation that this contract describes.
- The file also references a shared root contract (`openapi.root.yaml` under `shared/contracts`) for the common `Unauthorized`, `Forbidden`, `ValidationError` and `NotFound` responses and the `Id` schema. The `bearerAuth` scheme is used here too.

## Notes
- Money is net of VAT unless stated otherwise, grouped by currency and never converted.
- A sale is dated by `paidAt` and a reversal by the credit note's `issuedAt`. Days and bucket edges use the shop timezone (`NODE_SHOP_TIMEZONE`), at shop-local midnight.
- `/stats/sales` limits the range to 731 days or 400 buckets.
- Responses are never cached, because the data is the shop's money.
- `/stats/categories` rows do not sum to the total, because a product in two categories counts in both.
- Product and category figures read order lines as they were frozen at order time, so a deleted order drops out.
- Customers are matched by account, never by email, because all erased accounts share one placeholder address.
- `/stats/pipeline` omits the 422 response because it takes no parameters.
