---
source: src/modules/stats/controllers/get-stats.ts
source_sha256: 657dcd1d174643d7a9c84a53e53148b25edcaa67ab35dd818c43a1c779f94339
context_sha256: 6ab7a5c36f58f5b60af7c3148c6df91692905cef1867dd4434263fc02da072c3
generated_at: 2026-12-14T14:18:25.661436+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stats/controllers/get-stats.ts

## Purpose
Defines the HTTP controllers for the stats read endpoints (`/stats/*`). Each controller is a thin wrapper that pairs a strict zod query schema with a call to `statsService`, built on the shared `statsHandler` from `./respond`. All routes except the pipeline take a shop-local period.

## Key elements
- `getSalesStats`: `GET /stats/sales`. Takes period fields plus `interval`, and calls `statsService.getSalesStats(period)`.
- `getProductStats`: `GET /stats/products`. Takes period fields plus `limit`, an integer from 1 to 100 that defaults to 10. Blank values are treated as unset via `blankToUndefined`.
- `getProductSalesSeries`: `GET /stats/products/:productId`. It first calls `requireId`, which responds 404 with `stats.product-not-found` if the id is malformed. Otherwise it delegates to the private `productSeries` handler.
- `productSeries` (not exported): the actual series read. Takes period fields plus `interval`, and calls `statsService.getProductSeries(period, toStoredId(...))`.
- `getCategoryStats`: `GET /stats/categories`, period only.
- `getPaymentMixStats`: `GET /stats/payments`, period only. Calls `statsService.getPaymentMix`.
- `getOperationsStats`: `GET /stats/operations`. Returns cancellation, return and refund rates for a period.
- `getCustomerStats`: `GET /stats/customers`, period only.
- `getPipelineStats`: `GET /stats/pipeline`. A hand-written handler with no period. It calls `statsService.getPipelineStats()`, sends the result with `successResponse`, and routes errors through `catchAs`.

## Relationships
- `./respond` supplies `statsHandler`, `periodFields` and `intervalField`. Most controllers here are built from these.
- `../services` (`statsService`) provides all the data methods.
- `@infrastructure/http/controller` provides `namedHandler`, which wraps `getProductSalesSeries`, and `catchAs`, which handles errors in `getPipelineStats`.
- `@infrastructure/http/ids` provides `requireId`, the path-id check.
- `@infrastructure/persistence/create-repository` provides `toStoredId`, which normalizes the product id before it reaches the service.
- `@infrastructure/http/schemas` provides `blankToUndefined`.
- `@infrastructure/http/response` provides `successResponse`, used by the pipeline handler.
- `../routes` presumably binds these exports to the URLs in the doc comments. That wiring is not shown in this file.

## Notes
- All query schemas use `z.strictObject`, so unknown query parameters are rejected.
- `requireId` only validates the id. The path id may be typed in capitals, so `toStoredId` is applied separately to get the stored form.
- `getPipelineStats` does not use `statsHandler`, because it is a snapshot of the present and takes no period or query.
