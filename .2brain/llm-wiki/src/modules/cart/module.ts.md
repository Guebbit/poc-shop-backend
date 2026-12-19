---
source: src/modules/cart/module.ts
source_sha256: 2050ba66224f0b43d571a7307253e5e4f62ec34c4fb688d3b2d7b285b9c62871
context_sha256: 3ed0c9e26548cdde998ac26d15cdb99d1d72a31b5b06b49a1d9082b4eb2a7f13
generated_at: 2026-12-19T11:22:55.913757+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/module.ts

## Purpose
Manifest entry for the `cart` module (the shopping cart: one document per user, priced against the live catalogue). It default-exports an `AppModule` that wires up the cart's routes, config, rate limits, personal-data hooks, a domain-event subscription, and locales. It also documents, in the header comment, which modules cart depends on.

## Key elements
- **Default export** (`satisfies AppModule`), named `'cart'`, with these fields:
  - `mounts`: mounts `router` from `./routes` at `/cart`.
  - `config`: `[cartConfig.slice]`, from `./config`.
  - `rateLimits`: `cartRateLimits`, from `./rate-limits`.
  - `personalData`: one entry with section `'cart'`:
    - `collect` returns the user's cart lines from `cartService.get`, reduced to `{ productId, quantity }`.
    - `erase` calls `cartService.deleteByUserId(userId, session)`, so it joins the caller's hard-delete transaction.
  - `subscribe`: registers an `onDomainEvent` handler for `PRODUCT_DELETED`.
  - `locales`: the `locales` directory next to the file (`path.join(__dirname, 'locales')`).

## Relationships
- `src/kernel/registry.ts` supplies the `AppModule` type. `src/kernel/events.ts` supplies `onDomainEvent`.
- `src/modules/cart/routes.ts`, `src/modules/cart/config.ts`, `src/modules/cart/rate-limits.ts` and `src/modules/cart/services/index.ts` supply the router, config slice, rate limits and `cartService`.
- `@modules/products` supplies `PRODUCT_DELETED` and `productService`. The event is declared in `src/modules/products/asyncapi.domain-events.yaml`.
- The header comment lists dependencies on products, users, orders, delivery, payments, addresses, inventory and shop. The only imports in this file are from products (`@modules/products`) and the cart module's own files. The other modules appear only in the comment.
- Users reaches this module through the `personalData` hook's `erase` function, and products reaches it through the domain event. Neither is an import, which keeps the import graph acyclic.

## Notes
- `PRODUCT_DELETED` handler: it calls `productService.isLive(productId)` first. If the product is live again, it does nothing. Otherwise it calls `cartService.productRemoveFromCartsById(productId, titles)`. The check guards against a retried delivery arriving after a restore, which would tell a shopper "removed" about a product on sale.
- `collect` returns only the stored line, not the joined product. The product's name and price are catalogue data, and the shared `CartItem` contract is `additionalProperties: false`.
- The header points to `docs/modules/cart.md#its-neighbourhood` for more on the module's neighbours.
