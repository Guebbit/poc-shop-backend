---
source: src/modules/inventory/openapi.yaml
source_sha256: fa23aa1b28b74929d66a9de85012d776ec00fe954343464004be2d1a19bc7169
context_sha256: 50ef088d491a23090decaee468780d11473e4c6bed343128b44313753981ad07
generated_at: 2026-12-19T11:31:11.870689+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (version `0.1.0`) for the inventory module. It describes the admin-facing endpoints for stock counters, preorder allowances and the stock-movement ledger. It also declares the module's `Inventory` tag (family `Catalogue`) and its module-level error code.

## Key elements
- **Tag `Inventory`**: "Stock counters and the holds placed against them." Every operation files itself under it.
- **`x-error-codes`**: declares `INVENTORY_BELOW_RESERVED` (409). It means the requested on-hand count is below what open orders have already reserved.
- **`GET /inventory/levels`** (`listInventoryLevels`): the stock board. It returns each product's counters plus derived availability, most scarce first. Supports paging and a `lowOnly` filter. Returns `InventoryLevelsResponse`.
- **`GET /inventory/preorders`** (`listPreorderLevels`): preorder allowances and outstanding preorders, most outstanding first. It reports the cap and the paid/unpaid split. `backordered` is outstanding units, while `ordered` is the lifetime count from the ledger. Returns `PreorderLevelsResponse`.
- **`GET /inventory/levels/{productId}`** (`getInventoryLevel`): one product's level (`InventoryLevel`). Unknown product, missing level row and malformed id all return the same 404.
- **`PATCH /inventory/levels/{productId}`** (`updateInventoryLevel`): RFC 7396 merge-patch. It accepts `application/json` or `application/merge-patch+json`, with body `UpdateInventoryLevelRequest`.
  - Only `backorderLimit` is editable. `0` closes the allowance and `null` removes the cap.
  - Lowering the limit below the outstanding count is allowed and leaves existing orders alone.
  - An empty body is a no-op that returns the current level.
  - It writes no ledger row but is audited.
- **`GET /inventory/movements`** (`listStockMovements`): the ledger, newest first. It is paged and filterable by `productId` and `reason` (`StockMovementReason`). `meta.totalItems` counts everything matching the filters. Returns `StockMovementsResponse`.
- **`POST /inventory/levels/{productId}/receive`** (`receiveStock`): a supplier delivery. It raises `onHand` but not `reserved`.
  - It requires an `Idempotency-Key` header, via the shared `RequiredIdempotencyKeyHeader`.
  - Per-operation `x-error-codes`: 400 `IDEMPOTENCY_KEY_REQUIRED`; 409 `IDEMPOTENCY_IN_FLIGHT` and `IDEMPOTENCY_OUTCOME_UNKNOWN`; 422 `IDEMPOTENCY_KEY_MISMATCH`.
  - The request body is `ReceiptRequest`.
  - Further operations and the schema definitions fall beyond what is shown here. The `receive` description also refers to `adjust`.

## Relationships
- **`src/modules/inventory/authorization.yaml`**: a neighbor in the dependency graph. The operations here use the permissions `read:StockLevel`, `update:StockLevel` and `create:StockMovement` in their `security` blocks, with both `bearerAuth` and `apiKeyAuth`. This file does not show that definitions for these permissions live in `authorization.yaml`.

## Notes
- The read endpoints are for admins only. The descriptions say the raw counts must never be public. Customers see `availability`, `availabilityDate` and `quantityAvailable` from `GET /products/{id}/availability` instead.
- Shared building blocks (`PageParam`, `PageSizeParam`, `RequiredIdempotencyKeyHeader`, the `Id` schema, and the `Unauthorized`, `Forbidden`, `NotFound` and `ValidationError` responses) are pulled in by `$ref` from `shared/contracts/openapi.root.yaml`.
- List endpoints are queues or logs with a fixed order, so they deliberately have no `sort` parameter.
- `PATCH` is absolute and idempotent, so a retry is safe.
- `receive` replays the first answer for a retried key. If the first attempt never reported an outcome, the same key returns 409 `IDEMPOTENCY_OUTCOME_UNKNOWN` and runs nothing. Read the level back before retrying with a new key.
- Schemas are referenced as `#/components/schemas/...`. Their definitions are not in the part of the file shown here.
