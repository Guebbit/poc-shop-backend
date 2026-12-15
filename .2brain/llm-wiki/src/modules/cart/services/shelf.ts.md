---
source: src/modules/cart/services/shelf.ts
source_sha256: 5bf258e51b4b9a6b15dffcee9a7ca7f4521cab30fc6b012f92fb32123fea5fda
context_sha256: 7338205a6ae41af31aea1c6040c6c4f0a507a089c8536edb04653d0dfddc2e88
generated_at: 2026-12-14T12:22:10.492324+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/services/shelf.ts

## Purpose
Gathers what a cart merge needs to know about a set of products: the joined product document and how many units can currently be bought. It reads the catalogue and inventory together, once each, so a merge makes a fixed number of reads per request regardless of how many lines it carries. The module doc points to `docs/modules/cart.md#stock-checked-in-three-places`.

## Key elements
- **`Shelf`** (interface): one product's shelf.
  - `product`: the `Lean<ProductDocument>`, or `null` if the product is hard-deleted. The join is unscoped, so hidden or soft-deleted products still resolve.
  - `quantityAvailable`: how many can be bought now. `0` means it can't be bought, and `undefined` means no limit.
- **`readShelf(productIds)`**: deduplicates the ids, then runs `productService.findManyByIds` and `inventoryService.liveAvailabilityOf` in parallel (two reads in total). It returns a `Map<string, Shelf>` with one entry per distinct id, in first-seen order. An id with no product gets `product: null`. An id with no inventory entry gets `quantityAvailable: 0`.
- **`isListed(shelf)`**: returns true when the product exists, `active !== false`, and `deletedAt` is falsy. This is the same test `findPublicById` applies. A product that is merely off sale still counts as listed, but a hidden or deleted one does not.

## Relationships
- Calls `productService` from `@modules/products` and `inventoryService` from `@modules/inventory`. These are the public module entry points, which the neighbouring `index.ts` files presumably expose.
- Imports the `ProductDocument` type from `@modules/products`, whose model is in `src/modules/products/model.ts`.
- Imports the `Lean` type from `src/infrastructure/persistence/create-repository.ts`.
- Sits next to `merge.ts` in the cart services. Going by the module doc, `merge.ts` is the consumer of the shelf data.

## Notes
- Products are keyed by `String(product._id)`, so ids passed in must match that string form.
- Inventory's `quantityAvailable` can itself be `undefined`. In `readShelf`, `undefined` means unlimited stock, while a missing inventory entry means `0`.
- `isListed` takes a `Shelf` and checks only `product`, `active` and `deletedAt`. It does not check stock.
