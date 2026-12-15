---
source: src/modules/cart/module.ts
source_sha256: 2050ba66224f0b43d571a7307253e5e4f62ec34c4fb688d3b2d7b285b9c62871
context_sha256: 9b4023b7e06e2397c8b1dd604a117c34858af1192f64041b16aac6457415b8e0
generated_at: 2026-12-14T12:19:12.640106+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/module.ts

## Purpose
Module manifest for the shopping cart (one document per user, priced against the live catalogue). It wires the cart's routes, config, rate limits, personal-data hooks, domain-event subscription and locales into the kernel's module registry.

## Key elements
- **Default export** (`satisfies AppModule`): the manifest object, with these fields:
  - `name: 'cart'`.
  - `mounts`: mounts the `router` from `./routes` at `/cart`.
  - `config`: `[cartConfig.slice]`, taken from `./config`.
  - `rateLimits`: `cartRateLimits`, from `./rate-limits`.
  - `personalData`: one entry, section `'cart'`.
    - `collect` reads the user's cart through `cartService.get` and returns only `{ productId, quantity }` per line.
    - `erase` calls `cartService.deleteByUserId(userId, session)`, so it runs inside the caller's hard-delete transaction.
  - `subscribe`: registers an `onDomainEvent(PRODUCT_DELETED, ...)` handler. It checks `productService.isLive(productId)` and, if the product is not live, calls `cartService.productRemoveFromCartsById(productId, titles)`.
  - `locales`: the `locales` directory next to the file.

## Relationships
- `@kernel/registry`: supplies the `AppModule` type that the manifest must satisfy.
- `@kernel/events`: supplies `onDomainEvent`, used for the subscription.
- `./routes`, `./config`, `./rate-limits`, `./services`: the router, config slice, rate-limit definitions and `cartService` that the manifest wires together.
- `@modules/products`: supplies the `PRODUCT_DELETED` event and `productService`. Products reaches the cart only through that event, so there is no import back.
- `src/modules/cart/module.yaml`: the declarative manifest. The header comment lists the cart's dependencies as products, users, orders, delivery, payments, addresses, inventory and shop. The `module.yaml` files of addresses, api-keys and delivery are neighbors in the graph, but this file shows no direct interaction with them.
- `src/modules/cart/tests/integration/service.test.ts` and `tests/support/checkout-modules.ts`: neighbors in the graph. This file shows no direct interaction with them.
- `src/modules/wishlist/module.ts`: a neighbor in the graph. This file shows no direct interaction with it.

## Notes
- The import graph is kept acyclic on purpose. Products notifies the cart by domain event, and the users module reaches the cart through this module's own `personalData.erase` hook. Neither imports this module.
- The `PRODUCT_DELETED` handler skips products that are live again. A retried delivery can arrive after a restore, and removing the line would wrongly tell a shopper the product was removed.
- `collect` deliberately strips lines to the stored fields. Product name and price are catalogue data, not the caller's, and the shared `CartItem` contract has `additionalProperties: false`.
- Docs are referenced at `docs/modules/cart.md#its-neighbourhood`.
