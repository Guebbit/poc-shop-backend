---
source: src/modules/cart/services/preorder.ts
source_sha256: 94026616fbac1dc7e72a306cd2a760f33a7990432643a363c4ed2b0ef1160371
context_sha256: 83a8d387d603e860eadd8833d1d4623d2af7d52deb37ad89f699e036fa7b20e8
generated_at: 2026-12-14T12:21:44.447586+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/services/preorder.ts

## Purpose
Gives the cart the product-side facts about preorders and backorders before it queries the inventory ledger. The catalogue decides which joined products are on sale before release or may be bought on backorder, because `inventory` has no concept of a release date. The cart passes those ids on so `availableFor` can answer with the remaining allowance instead of the shelf count. See `docs/modules/cart.md#line-availability`.

## Key elements
- `preorderIdsOf(lines)` returns a `ReadonlySet<string>` of product ids whose joined product is non-null and satisfies `isPreorder(product, new Date())`. The ids are meant to be passed to `inventoryService.availableFor`.
- `backorderIdsOf(lines)` has the same shape. It returns the ids of released products that satisfy `isBackorder(product, new Date())`, meaning their lines may spill past the shelf into the cap.
- `availabilityProductOf(product)` maps a joined product to an `AvailabilityProduct`. It copies `active`, `purchasable` and `deletedAt` and adds computed `preorder` and `backorder` flags. It returns `null` (or the falsy input) when the product is `null`.
- `JoinedProduct` (internal type) is `Lean<ProductDocument> | null`. `null` stands for a hard-deleted product.

## Relationships
- **`src/modules/products/index.ts`** supplies the `isPreorder` and `isBackorder` predicates and the `ProductDocument` type. The rules themselves live in **`src/modules/products/domain/preorder.ts`** and **`src/modules/products/domain/backorder.ts`**, and **`src/modules/products/model.ts`** defines the product document.
- **`src/infrastructure/persistence/create-repository.ts`** supplies the `Lean` type used for the joined product.
- **`src/modules/cart/domain/index.ts`** supplies the `AvailabilityProduct` type. **`src/modules/cart/domain/availability.ts`** is the availability rule that consumes the shape `availabilityProductOf` produces.
- **`src/modules/cart/services/checkout.ts`** is a graph neighbour of this file, so it is likely a consumer of these helpers. The file content doesn't show how it uses them.

## Notes
- Each call evaluates `new Date()` on its own, so there is no shared clock. Within one cart pass, the preorder flag, the backorder flag and the id sets can each be computed at slightly different instants.
- Hard-deleted (`null`) products are skipped by both id helpers. `availabilityProductOf` passes them through as `null` so the caller has to handle that case.
- The helpers take any `{ productId, product }` shape, so they aren't tied to a specific cart-line type.
