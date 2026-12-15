---
source: src/modules/inventory/services/availability.ts
source_sha256: 800a9493f3d84d3a0d0821cb4f5e2a8c523a81e7d60176e2ec802a7d5a8867de
context_sha256: b95dd7c4c8a2c8dc4ee8d2f85ba90186c6b80b11ea6f1c294c766e466bdb0d19
generated_at: 2026-12-14T12:40:37.814047+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/inventory/services/availability.ts

## Purpose
Implements the availability reads: what a shopper is told about a product's stock, served under the catalogue's URLs (`GET /products/{id}/availability` and `GET /products/availability?id=…`). It also owns the Redis cache for these answers: one `availability:<id>` entry per product, with a 60-second TTL. The TTL covers what no write announces, such as a release or restock date passing or the shop's calendar day changing.

## Key elements
- `AVAILABILITY_TTL_SECONDS` (60) and `keyOf(productId)`: the TTL and the cache key (`availability:<id>`).
- `storedSchema` / `Stored`: a zod schema for a cache entry. It holds `productId`, `availability` (`in_stock`, `out_of_stock`, `preorder` or `backorder`), optional `availabilityDate`, optional `quantityAvailable`, `active` and `deletedAt`. An absent `quantityAvailable` means "no limit".
- `parseStored`: parses cached text with `getJson` and the schema. Anything missing or malformed is treated as a cache miss.
- `judge(ids)`: reads stock levels (`stockLevelRepository.findManyByProductIds`) and products (`productService.findManyByIds`) together. It computes availability with `availabilityOf` and `BACKORDER_PROMISE_DAYS`, and converts dates with `shopDayOf`. It stores nothing and returns `Judged` entries, which are `Stored` plus `shelf`. A product with no level row reads as 0 available. Products that don't exist are omitted.
- `build(ids)`: calls `judge`, drops `shelf`, writes each entry to the cache with the TTL, and returns the entries.
- `entriesOf(ids)`: does one multi-get on the cache and rebuilds only the missing entries through `build`.
- `readMany(ids, caller)`: de-duplicates ids and gets entries through `entriesOf`. It then filters them per caller with `permitsOnRows(caller ?? anonymousCaller(), 'Product', ['read'])` and returns `ProductAvailability[]` in the order asked.
- `availabilityOfProducts(ids)` (exported): returns a map of product id to `Availability` for system callers. It reads through the cache and does no permission check.
- `liveAvailabilityOf(ids)` and `LiveAvailability` (exported): return availability plus `shelf` for each product, read straight from the ledger and never from the cache.
- `getProductAvailability(id, caller)` (exported): the single-product endpoint. It returns `generateSuccess`, or a 404 (`products.not-found`) when the product is unknown or hidden from the caller.
- `listProductAvailability(ids, caller)` (exported): the batch endpoint. It returns `{ items }`.
- A further export deletes the `availability:<id>` entries after stock moves or term changes. Its definition is cut off in the source I was given, so it is not described here.

## Relationships
- **Cache** (`src/infrastructure/adapters/cache.ts`): uses `getCacheValues`, `setCacheValue` and `deleteCacheValues`. The adapter adds its own key prefix.
- **Response and i18n** (`src/infrastructure/http/response.ts`, `src/infrastructure/i18n/index.ts`): `generateSuccess` and `generateReject` build the HTTP results, and `t` supplies the 404 message. The `src/infrastructure/i18n/context.ts` neighbor is not referenced in the visible code.
- **Kernel** (`src/kernel/permissions.ts`, `src/kernel/ability.ts`): `anonymousCaller` stands in for a guest, and `permitsOnRows` applies the per-caller visibility check.
- **Repository** (`src/modules/inventory/repository.ts`): `stockLevelRepository` supplies the level rows.
- **Controllers** (`src/modules/inventory/controllers/get-product-availability.ts`, `src/modules/inventory/controllers/list-product-availability.ts`): the HTTP handlers for the two read endpoints. The ID bound of 100 for the batch endpoint is checked there.
- **Module and sibling services** (`src/modules/inventory/module.ts`, `src/modules/inventory/services/index.ts`, `src/modules/inventory/services/holds.ts`, `src/modules/inventory/services/admin.ts`): per the header comment, `module.ts` clears entries on the product terms-changed and product deleted events, and every stock move clears them too. The visible code doesn't show how `holds.ts`, `admin.ts` or `index.ts` interact with this file.
- **Cart** (`src/modules/cart/services/view.ts`): a neighbor in the graph. The visible code doesn't show the interaction. `liveAvailabilityOf`'s doc says it serves cart writes that clamp quantities.
- **Delivery tests** (`src/modules/delivery/tests/unit/fulfillment.test.ts`): a neighbor in the graph. The visible code doesn't show the interaction.

## Notes
- The cache key has no caller in it. Visibility is therefore judged after the read, so a cache hit and a rebuild give the same result. Hidden or removed products are returned to staff (`display:Product`) and left out for everyone else, guests included.
- `availabilityOfProducts` ignores visibility. A hidden or removed product reads `out_of_stock` instead of being absent, so it is never mistaken for one that came back.
- `liveAvailabilityOf` bypasses the cache on purpose, so a quantity clamp never judges a number that a stock move has already changed. It uses the same `judge` function as the HTTP reads.
- Cached entries can be up to 60 seconds stale for date-driven changes. Stock moves and product changes clear the entries explicitly.
