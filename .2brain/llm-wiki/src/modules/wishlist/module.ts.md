---
source: src/modules/wishlist/module.ts
source_sha256: ed2a85f36588ede92f19788eea4d00c52411bb87c7aaea8df883056102536b64
context_sha256: 98fe2d7cd3320c15fcca82c79ea935aef3cb5ab17a14942a76b4c26aa2af97ef
generated_at: 2026-12-14T15:04:15.857811+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/module.ts

## Purpose
Declares the wishlist module's manifest entry (an `AppModule`). The wishlist is one document per user holding only product references. The file wires up its HTTP routes, config slice, personal-data hooks, a domain-event subscription, and locales. It deliberately avoids importing modules that would create import cycles.

## Key elements
- **Default export** (`satisfies AppModule`): the module manifest.
  - `name: 'wishlist'`.
  - `mounts`: mounts `router` at `/wishlist`.
  - `config`: registers `wishlistConfig.slice`.
  - `personalData`: one `wishlist` section.
    - `collect` returns `wishlistService.exportLines(subject.userId)`.
    - `erase` calls `wishlistService.removeByUserId(userId, session)`. It joins the caller's hard-delete transaction.
  - `subscribe`: registers a `PRODUCT_DELETED` handler with `onDomainEvent`. It calls `wishlistService.removeByProductId(productId, titles)`, unless `productService.isLive(productId)` is true.
  - `locales`: `path.join(__dirname, 'locales')`.

## Relationships
- `src/kernel/registry.ts`: supplies the `AppModule` type that the manifest must satisfy.
- `src/kernel/events.ts`: supplies `onDomainEvent`, used to subscribe to `PRODUCT_DELETED`.
- `src/modules/products/index.ts`: supplies `PRODUCT_DELETED` and `productService`, used for the `isLive` check.
- `src/modules/wishlist/routes.ts`, `service.ts`, `config.ts`: supply the router, the `wishlistService` (export, removal by user, removal by product), and `wishlistConfig`.
- The header comment says the module depends on products and cart. The cart dependency is for move-to-cart, which writes a line. `src/modules/cart/module.ts` is not imported in this file.
- Tests such as `tests/integration/erasure-shop.test.ts` and `src/modules/cart/tests/integration/product-restored-meanwhile.test.ts` exercise this behavior. The file itself doesn't reference them.

## Notes
- Cleanup is decoupled on purpose. Product deletion arrives through a domain event, and account erasure goes through this module's own `personalData.erase` hook. Neither is an import, so the import graph stays acyclic.
- The `isLive` guard exists because a retried `PRODUCT_DELETED` delivery can arrive after the product is restored. Removing the line then would tell a shopper "removed" about a product that is on sale.
- Per the header comment, the module has no business rules worth modelling. Deleting it would cost a convenience, not a capability.
