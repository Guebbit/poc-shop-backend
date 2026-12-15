---
source: src/modules/cart/services/index.ts
source_sha256: 13ad4106c3d4d4a8101ec0b3838a9f4f71c6fe71f03ad667b0fdd5486b0f049f
context_sha256: 74ce11b30a1f4f1cbdfc66505883d6220907de19544e3f62be503580286bbb9e
generated_at: 2026-12-14T12:21:00.504040+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/services/index.ts

## Purpose
Barrel file for the cart module's service layer. It collects the per-flow service files (`items`, `checkout`, `reorder`, `merge`, `cleanup`) into a single `cartService` object. Cart operations are identified by `userId`. Controllers and sibling modules call through this object, never the bare functions.

## Key elements
- `cartService`: the exported object that maps public method names to implementations in the flow files:
  - **Reading:** `get`, `getForBadge`, `getForView` (from `items`).
  - **Item mutation:** `setItemById`, `addItem`, `updateItemQuantity`, `addItemById`, `removeItemById`, `remove` (from `items`).
  - **Shipping:** `setShippingMethod` (from `items`).
  - **Checkout:** `orderConfirm` (from `checkout`).
  - **Reorder:** `reorderIntoCart` (from `reorder`).
  - **Merge:** `merge` (from `merge`).
  - **Cleanup:** `deleteByUserId` and `productRemoveFromCartsById` (from `cleanup`).
- `CheckoutChoices`: type re-exported from `./checkout`.
- `MergeResult`: type re-exported from `./merge`.

## Relationships
- **Controllers:** `delete-cart-item`, `delete-cart-items`, `get-cart-summary`, `get-cart`, `patch-cart-item`, `post-cart-items`, `post-cart-merge`, `post-checkout`, `post-reorder` and `put-cart-shipping-method` depend on this file, which is the service entry point for the HTTP handlers.
- **`checkout.ts` and `cleanup.ts`:** both are neighbors in this directory and are wired into `cartService` (`orderConfirm`, `deleteByUserId`, `productRemoveFromCartsById`). `items`, `reorder` and `merge` are also imported here.
- **`src/modules/cart/index.ts` and `module.ts`:** neighbors in the graph. They presumably expose the service at module level.
- **`src/modules/addresses/tests/integration/checkout.test.ts`:** an integration test in the addresses module that is linked to this file in the graph.

## Notes
- Convention: one file per flow rather than one large service file. Add new operations in the matching flow file, then register them here.
- Some exported names differ from the underlying function names, e.g. `get` maps to `items.cartGet` and `merge` maps to `merge.cartMerge`.
- Shipping-method and item operations all live in `items`, not in separate files.
