---
source: src/modules/stock-alerts/openapi.yaml
source_sha256: 9ddb7cee99347182836d9403918ef1f4c4a6fe5106b08597f9d1068accddb972
context_sha256: f474939c44a6600dad6112f30d4923a2824dbc87cc785bc9cc86af367358db7a
generated_at: 2026-12-14T14:20:05.283501+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/openapi.yaml

## Purpose
OpenAPI 3.1 contract for the `stock-alerts` module. It describes the API for "back-in-stock" requests: an authenticated user asks to be told once (one mail plus one inbox message) when a product they cannot order becomes orderable again. It also declares the module's error codes and its section of the account data export.

## Key elements
- **Tag `StockAlerts`** (`x-family: Catalogue`): groups all operations in this module.
- **`GET /stock-alerts`** (`listStockAlerts`): returns the caller's open requests, newest first. It is never paginated and never answers 404; an empty list is the empty state. Answered requests are deleted, so they never appear.
- **`POST /stock-alerts`** (`createStockAlert`): records a request for the `productId` in the body. It is idempotent: asking again for the same product returns the same 200. The response is always the full list. Errors: 401, 404 (hidden or deleted product), 409, 422 (missing or malformed `productId`).
- **`DELETE /stock-alerts/{productId}`** (`deleteStockAlert`): cancels the caller's own request and returns the remaining list. It answers 404 if the caller holds no such request, so a stale client view is detected.
- **`x-error-codes`**:
  - `STOCK_ALERT_LIMIT_REACHED` (409): the account already waits for `NODE_STOCK_ALERTS_MAX` products (default 100).
  - `STOCK_ALERT_PRODUCT_BUYABLE` (409): the product can be ordered now.
  - The POST operation lists both under its `409` response.
- **`x-personal-data.stockAlerts`**: an array of `StockAlert` that the bundler adds to `AccountExportResponse` for `POST /account/export`.
- **Schemas**:
  - `CreateStockAlertRequest`: `{ productId }`, no extra properties.
  - `StockAlert`: `{ productId, createdAt (date-time) }`.
  - `StockAlertsResponse`: `{ items: StockAlert[] }`.

## Relationships
- **`module.ts`** is the module's code-side counterpart. This file is the contract for the routes it implements. The YAML does not reference `module.ts` directly, so the link is by convention only.

## Notes
- All three operations return the entire current list (`StockAlertsResponse`), not a single resource. The description says a request has no URL of its own.
- A request is consumed when answered. Its single mail is sent on the strength of the original click, so nothing else is sent.
- "Can be ordered" covers shelf units, an open backorder, a preorder with allowance left, or back on sale.
- The limit applies only to requests for other products. Re-requesting an existing one is never refused.
- Shared pieces (the `Unauthorized`, `NotFound`, `Conflict` and `ValidationError` responses, the `ProductIdPathParam` parameter and the `Id` schema) are `$ref`'d from `shared/contracts/openapi.root.yaml`. The `bearerAuth` scheme is used but not defined here.
- Removing the module removes its export section.
