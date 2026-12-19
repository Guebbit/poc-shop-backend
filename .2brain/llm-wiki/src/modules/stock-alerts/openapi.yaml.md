---
source: src/modules/stock-alerts/openapi.yaml
source_sha256: 9ddb7cee99347182836d9403918ef1f4c4a6fe5106b08597f9d1068accddb972
context_sha256: 0baf6c088e05968e5d6e3a00b26f1e3d6a695e99ded6af49460b477f8d3ee2a8
generated_at: 2026-12-19T12:13:33.721124+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/stock-alerts/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract for the `stock-alerts` module (version `0.1.0`). It describes "back-in-stock" requests. A user asks to be told once, by one mail and one inbox message, when a product they can't order can be ordered again. The file also declares the module's error codes and its contribution to the account data export.

## Key elements
- **Tag `StockAlerts`** (`x-family: Catalogue`): groups all operations in this file.
- **`GET /stock-alerts`** (`listStockAlerts`): lists the caller's open requests, newest first. It is never paginated, and an empty list is returned instead of a 404. Responses: 200, 401.
- **`POST /stock-alerts`** (`createStockAlert`): registers a request for the `productId` in the body.
  - Asking again for the same product is idempotent. It returns 200 with the whole list.
  - Responses: 200, 401, 404 (hidden or deleted product), 409, 422 (missing or malformed `productId`).
- **`DELETE /stock-alerts/{productId}`** (`deleteStockAlert`): cancels the caller's own request and returns the remaining list. A request the caller doesn't hold gives 404. Responses: 200, 401, 404.
- **`x-error-codes`**:
  - `STOCK_ALERT_LIMIT_REACHED` (409): the account already waits for `NODE_STOCK_ALERTS_MAX` products (100 by default).
  - `STOCK_ALERT_PRODUCT_BUYABLE` (409): the product can already be ordered.
  - The POST operation lists both under its `409` response.
- **`x-personal-data.stockAlerts`**: an array of `StockAlert`. The bundler adds it to `AccountExportResponse` for `POST /account/export`.
- **Schemas**:
  - `CreateStockAlertRequest`: `{ productId }`.
  - `StockAlert`: `{ productId, createdAt }`, with `createdAt` as a date-time.
  - `StockAlertsResponse`: `{ items: StockAlert[] }`.
  - All three use `additionalProperties: false`.

## Relationships
- **`shared/contracts/openapi.root.yaml`**: this file references it by relative `$ref` for the shared responses `Unauthorized`, `NotFound`, `Conflict` and `ValidationError`. It also takes the `ProductIdPathParam` parameter and the `Id` schema from it. All operations use `bearerAuth`.
- **`src/modules/tasks/openapi.yaml`**: no reference appears in this file's content. It is a sibling module contract, and the pattern here (module-local tags, `x-error-codes`, `x-personal-data`) is presumably shared with it.

## Notes
- Every `409` is documented through the shared `Conflict` response. The specific codes are declared in the operation-level `x-error-codes`.
- A request is single-use. It is deleted once answered, so answered requests never appear in the list.
- The `x-personal-data` comment says removing the module removes its export section.
- A product that is hidden or deleted gives 404 on POST.
- The limit is enforced only for requests on other products. Re-requesting a product already waited for is never refused.
- The list response is returned for all three operations because a request has no URL of its own.
- The "back in stock" condition covers shelf units, an open backorder, a preorder with allowance left, or the product being back on sale.
