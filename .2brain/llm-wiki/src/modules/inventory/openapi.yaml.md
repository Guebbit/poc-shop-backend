---
source: src/modules/inventory/openapi.yaml
source_sha256: fa23aa1b28b74929d66a9de85012d776ec00fe954343464004be2d1a19bc7169
context_sha256: 29c97bffa8d986da624f3ddba87d6d68f4a58297503e3ac12066cf90422dfde4
generated_at: 2026-12-14T12:39:33.394580+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/openapi.yaml

## Purpose
OpenAPI 3.1.0 contract (v0.1.0) for the inventory module. It describes the admin-facing HTTP API for stock counters, preorder allowances and the stock-movement ledger. Shared pieces (pagination parameters, error responses, `Id` schema, idempotency header) are referenced by relative path from a shared root contract, `shared/contracts/openapi.root.yaml`.

## Key elements
- **Tag `Inventory`**: family `Catalogue`; "Stock counters and the holds placed against them."
- **`x-error-codes`**: module-level `INVENTORY_BELOW_RESERVED` (409), raised when the requested on-hand count is below what open orders already reserve. Operations can also declare their own `x-error-codes` by status.
- **`GET /inventory/levels`** (`listInventoryLevels`): the stock board, paged, most scarce first. Optional `lowOnly` filter limits it to products at or under the low-availability threshold. Returns `InventoryLevelsResponse`.
- **`GET /inventory/preorders`** (`listPreorderLevels`): products with a preorder allowance or outstanding preorder, most outstanding first. Returns `PreorderLevelsResponse`.
- **`GET /inventory/levels/{productId}`** (`getInventoryLevel`): one product's level, with raw counters and derived `available`. Returns `InventoryLevel`.
- **`PATCH /inventory/levels/{productId}`** (`updateInventoryLevel`): RFC 7396 merge-patch, accepted as `application/json` or `application/merge-patch+json`. Only `backorderLimit` is editable. Needs `update:StockLevel`.
- **`GET /inventory/movements`** (`listStockMovements`): the ledger, newest first, paged. Filters: `productId`, `reason` (`StockMovementReason`). Returns `StockMovementsResponse`.
- **`POST /inventory/levels/{productId}/receive`** (`receiveStock`): supplier delivery that raises `onHand` and leaves `reserved` unchanged. Needs `create:StockMovement` and a required `Idempotency-Key`. Body is `ReceiptRequest`. The visible part of the file ends partway through this operation; `adjust` is mentioned in descriptions but is not in the visible portion.

## Relationships
- `src/modules/inventory/module.ts` is the module's code-side counterpart. The file only shows the contract, not the wiring, so any link beyond "same module" is not visible here.
- Response and request schemas (`InventoryLevel`, `InventoryLevelsResponse`, `PreorderLevelsResponse`, `UpdateInventoryLevelRequest`, `StockMovementsResponse`, `StockMovementReason`, `ReceiptRequest`) are referenced through `#/components/schemas/...`.

## Notes
- All operations are admin-only. Each accepts either `bearerAuth` or `apiKeyAuth` with a scope: `read:StockLevel`, `update:StockLevel` or `create:StockMovement`. Customers get availability from `GET /products/{id}/availability`, not from here.
- The shared root contract supplies `PageParam`, `PageSizeParam`, `RequiredIdempotencyKeyHeader`, the `Id` schema, and the `Unauthorized`, `Forbidden`, `NotFound` and `ValidationError` responses.
- List endpoints are queues or logs, so they have no `sort` parameter. The movements list is paged, with `meta.totalItems` counting all matches, so history is not misreported as complete.
- `backorderLimit` semantics: `0` closes backordering, `null` removes the cap, and lowering it below the outstanding count leaves existing orders alone and only refuses new ones. `backordered` counts outstanding units, not units ever sold; `ordered` is the lifetime count from the ledger.
- PATCH is a merge-patch with absolute, idempotent semantics. It writes no ledger row because it is not a stock movement, but it is audited. An empty body changes nothing and returns the current level.
- `receive` idempotency errors:
  - 400 `IDEMPOTENCY_KEY_REQUIRED`.
  - 409 `IDEMPOTENCY_IN_FLIGHT`.
  - 409 `IDEMPOTENCY_OUTCOME_UNKNOWN`: the stock level should be read back before retrying with a new key.
  - 422 `IDEMPOTENCY_KEY_MISMATCH`.
- For `GET /inventory/levels/{productId}`, an unknown product, a product with no level row and a malformed id all return the same 404.
