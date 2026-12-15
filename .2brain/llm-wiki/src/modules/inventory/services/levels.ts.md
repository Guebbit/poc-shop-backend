---
source: src/modules/inventory/services/levels.ts
source_sha256: e3de94f019ede4304ed3377e0d822450b144e5db205981d881e982ef478a9bc0
context_sha256: 6f82a618f49f80c98e0bbbc9fac46aaa1fe890af43a932a86e44b87bfe4487b6
generated_at: 2026-12-14T12:40:55.508496+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/services/levels.ts

## Purpose
Owns stock-level rows and the reads built on them for the inventory module: the stock board, the preorder board, the low-stock gauge, single-level lookup, availability for checkout, and the stock-movement ledger. It also holds the two lifecycle helpers that `module.ts` listeners use to create and erase a product's level row.

## Key elements
- `openLevel(productId)`: inserts a zero-stock level row if absent (`insertIfAbsent`). It is idempotent, so it is safe under at-least-once outbox delivery. It books no units, because units enter only through `receive`. Marked `@internal`; used by the `product.created` listener.
- `removeLevel(productId)`: deletes a product's level row. It is meant only for hard deletes. Soft deletes and restores must leave the counters untouched. Marked `@internal`; used by the `product.deleted` listener.
- `availableFor(productIds, preorderIds?, backorderIds?)`: returns a `Map<productId, StockPosition>` of `{ available, shelf }`.
  - Preorder products: `available` is `roomOn(level)`, the remaining `backorderLimit` allowance.
  - Backorder products: `available` is shelf plus `roomOn(level)`.
  - All others: `available` equals the shelf count.
  - Either room can be `Infinity`, never `null`. A product with no level row is absent from the map.
- `listPreorders(filters)`: paged preorder board. It calls `stockLevelRepository.preorderBoard`, then fetches titles and release dates via `productService.findManyByIds`. Rows are presented with `presentPreorderLevel`, with `sellsAgainstCap` true when the product is a preorder (`isPreorder`) or has `allowBackorder === true`.
- `listLevels(filters)`: paged stock board, scarcest first. It calls `stockLevelRepository.stockBoard`, with `maxAvailable: lowStockThreshold()` when `lowOnly` is set. Titles are composed in from `productService`, and rows are presented with `presentInventoryLevel`.
- `getLevel(productId)`: returns one product's level as `ResponseSuccess<InventoryLevel>`, or a 404 (`inventory.product-not-found`) when the product or its level row is missing.
- `lowStockCount()`: counts publicly visible products at or below the low-stock threshold, excluding preorders. It combines `lowAvailabilityProductIds` with `productService.countPublic`. It is the gauge `metrics.ts` scrapes.
- `listMovements(filters)`: paged ledger of `StockMovement`, newest first, via `stockMovementRepository.search(filters, UNSCOPED)`.

## Relationships
- **`../repository`**: supplies `stockLevelRepository` (`insertIfAbsent`, `deleteByProductId`, `findManyByProductIds`, `findByProductId`, `preorderBoard`, `stockBoard`, `lowAvailabilityProductIds`) and `stockMovementRepository`.
- **`../domain`**: `roomOn` computes the room under the backorder cap.
- **`../config`**: `lowStockThreshold()` sets the scarcity cutoff.
- **`../presenter`**: `presentInventoryLevel` and `presentPreorderLevel` shape the output rows.
- **`./types`**: `LevelFilters`, `MovementFilters`, `StockPosition`.
- **`@modules/products`**: `productService` (`findManyByIds`, `findByIdRaw`, `countPublic`) and `isPreorder`. The catalogue supplies titles and release dates.
- **`@infrastructure/persistence/search`**: `normalizePagination`, `buildPaginatedMeta`, `PaginatedMeta`, `PaginationInput`.
- **`@infrastructure/persistence/create-repository`**: `UNSCOPED` is passed to the ledger search.
- **`@infrastructure/http/response`**: `generateSuccess` and `generateReject` build `getLevel`'s result.
- **`@infrastructure/i18n`**: `t` provides the 404 message.
- **`module.ts`**: its `PRODUCT_CREATED` and `PRODUCT_DELETED` listeners call `openLevel` and `removeLevel`.

## Notes
- The stock board is paged and sorted inside mongod on `stocklevels` alone. Product titles are added afterwards by API composition (`productService`), not a cross-module join.
- In `listLevels`, a product that `findManyByIds` cannot find falls back to its id as the title rather than dropping the row, so a counter that still holds units is never hidden.
- Whether a product is a preorder or open to backorder is decided by the catalogue and passed into `availableFor`. This module does not decide it.
- `listMovements` passes no sort argument on purpose. The default sort is the order that keeps a paged ledger stable.
- The level is the only source of stock. The product holds no count.
