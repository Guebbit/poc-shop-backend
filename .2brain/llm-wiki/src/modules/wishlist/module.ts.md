---
source: src/modules/wishlist/module.ts
source_sha256: ed2a85f36588ede92f19788eea4d00c52411bb87c7aaea8df883056102536b64
context_sha256: 84580945b4f3e81bf9d20c947adbe14ca0a28d7cc604411102b0d9e66c650357
generated_at: 2026-12-19T12:28:16.493377+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/wishlist/module.ts

## Purpose
Manifest entry for the wishlist module, which holds one document per user containing only product references. It registers the module's routes, config, personal-data hooks, domain-event subscription, and locales with the app's module registry. The module depends on products and cart (move-to-cart writes a line). Cleanup is wired through events and hooks rather than imports, which keeps the import graph acyclic.

## Key elements
- **Default export** (`satisfies AppModule`) is the module manifest, with these fields:
  - `name: 'wishlist'`.
  - `mounts`: mounts the `router` from `./routes` at `/wishlist`.
  - `config`: `[wishlistConfig.slice]`, the module's config slice.
  - `personalData`: one section, `wishlist`.
    - `collect` calls `wishlistService.exportLines(subject.userId)`.
    - `erase` calls `wishlistService.removeByUserId(userId, session)`. It joins the caller's hard-delete transaction.
  - `subscribe`: registers a `PRODUCT_DELETED` listener via `onDomainEvent`.
  - `locales`: the `locales` directory next to the file.
- **`PRODUCT_DELETED` handler** calls `productService.isLive(productId)`. If the product is not live, it calls `wishlistService.removeByProductId(productId, titles)`.

## Relationships
- `src/kernel/registry.ts` supplies the `AppModule` type that the manifest must satisfy.
- `src/kernel/events.ts` supplies `onDomainEvent`, used for the subscription.
- `src/modules/products/index.ts` supplies `PRODUCT_DELETED` and `productService`. The event is described in `src/modules/products/asyncapi.domain-events.yaml`.
- `src/modules/wishlist/routes.ts`, `src/modules/wishlist/service.ts` and `src/modules/wishlist/config.ts` supply the router, `wishlistService` and `wishlistConfig`. `src/modules/wishlist/openapi.yaml` documents the HTTP API.
- `src/modules/shop-tasks/module.ts` is a sibling module manifest.
- `tests/integration/erasure-shop.test.ts` and the cart test `src/modules/cart/tests/integration/product-restored-meanwhile.test.ts` cover the erasure and restore behavior.

## Notes
- The `isLive` check guards against retried deliveries. A `PRODUCT_DELETED` event can arrive after the product has been restored. Removing the line then would tell a shopper "removed" about a product that is on sale.
- Erasure goes through `personalData.erase`, not an event or an import from another module.
- The header comment says the module has no business rules worth modelling. Deleting it would cost a convenience, not a capability.
