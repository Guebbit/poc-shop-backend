---
source: src/modules/orders/controllers/get-purchase-holds.ts
source_sha256: eed82c7c05ce4ab70496e8a1527de2ff7e19a5fc11b0f1c545b2f36cb18c8d53
context_sha256: f11cccf06e4b8e82009cb3517ee287f1a74dd3c769c3c73db3046040beff7d53
generated_at: 2026-12-14T13:19:04.404030+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/controllers/get-purchase-holds.ts

## Purpose
Controller for `GET /purchase-holds`, which returns a page of the accounts the shop has paused or flagged. It is for staff use. The file defines the request query schema and builds the controller from the shared search-controller factory.

## Key elements
- `purchaseHoldsQuerySchema` (module-private): extends the generated strict `ListPurchaseHoldsQueryParams` schema, so an unknown query key is a 422. It overrides four fields:
  - `page` uses `pageSchema`.
  - `pageSize` uses `pageSizeSchema`.
  - `held` uses `optionalBooleanSchema` piped into `z.literal(true).optional()`.
  - `review` uses the same `held` pipeline.
- `getPurchaseHolds` (exported): the controller, created with `createSearchController`. It uses entity name `'purchaseHolds'`, the schema above, and a `runSearch` callback that calls `orderService.listPurchaseHolds(parsed)`.

## Relationships
- `src/infrastructure/http/schemas.ts`: supplies `optionalBooleanSchema`, `pageSchema` and `pageSizeSchema`, which the query schema uses.
- `src/infrastructure/surfaces/create-search-controller.ts`: supplies `createSearchController`, which wraps the entity name, schema and `runSearch` into the controller.
- `src/modules/orders/services/index.ts`: supplies `orderService`. `listPurchaseHolds` does the actual lookup.
- `src/modules/orders/purchase-hold-routes.ts`: a graph neighbor of this file. The file itself doesn't show how the two connect. Presumably the routes file registers `getPurchaseHolds`, but that isn't visible here.

## Notes
- `held` and `review` accept only `true` or absent. There is no "not held" list, so `false` is a 422.
- Absent values stay absent. `normalizePagination` owns the defaults, not this schema.
- Access is staff only (`read:PurchaseHold`), per the doc comment. The permission check isn't in this file.
- Per the doc comment, the service looks up each account to get its name.
- The base `ListPurchaseHoldsQueryParams` schema is imported from `@api/schemas.zod`.
- Further background is in `docs/modules/orders.md#the-purchase-hold`.
