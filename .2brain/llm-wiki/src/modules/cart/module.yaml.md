---
source: src/modules/cart/module.yaml
source_sha256: 44b273181439594aa4ee90bf81ffebef1760501c5247b34c7ad1d697ce911a85
context_sha256: 7989dc424b0f6e980937de2a69e132e2e82de2c663f6320c7dc9ffc940d8c63f
generated_at: 2026-12-14T12:19:19.215189+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/module.yaml

## Purpose
Module manifest for the `cart` module. It declares the module's summary ("One document per user, and checkout, the transaction the whole shop turns on."), its subdomain (`core`), its tag (`tier:shop`), the other modules it depends on, and the rate limits for its endpoints.

## Key elements
- `summary`, `subdomain: core`, `tags: [tier:shop]`: descriptive metadata and classification.
- `dependsOn`: the modules the cart uses, each with an inline comment giving the reason:
  - `addresses`: the checkout's delivery address.
  - `delivery`: shipping price, as pure functions.
  - `inventory`: how much can be sold, read from the ledger.
  - `orders`: `placeOrder`, the one function every order is written through.
  - `payments`: `listPaymentMethods`, used to validate the requested method.
  - `products`: prices and availability.
  - `shop`: the currency and the countries the shop ships to.
  - `users`: the buyer.
- `rateLimits.checkout`: "Checkouts attempted".
  - Namespace `checkout`.
  - Env var `NODE_CHECKOUT_RATE_LIMIT_MAX`, default max 10.
  - `windowMs: shared`, `audited: true`.
  - Applies to `POST /cart/checkout`, keyed on the account rather than the address. The file's stated reason is that each placed order holds stock and writes an order, a mail and a cache wipe. An address-keyed budget would let one signed-in account behind a shared address starve every other caller on it.
- `rateLimits.cartMerge`: "Cart merges".
  - Namespace `cart-merge`.
  - Env var `NODE_CART_MERGE_RATE_LIMIT_MAX`, default max 10.
  - `windowMs: shared`, `audited: true`.
  - Applies to `POST /cart/merge`: up to 100 lines per call, each a catalogue read and a cart write. Every request counts.

## Relationships
- `module.ts`: the TypeScript implementation of the module that this manifest describes.
- `openapi.yaml`: documents the HTTP API. The `POST /cart/checkout` and `POST /cart/merge` endpoints named in the rate limits belong to it.
- `asyncapi.domain-events.yaml`: the cart module's domain-event spec, a sibling of the manifest.
- `src/modules/delivery/module.ts` and `src/modules/delivery/authorization.yaml`: the manifest declares `delivery` as a dependency, so the cart prices shipping through it.

## Notes
- Both rate limits use `windowMs: shared`, meaning the window value is not set in this file.
- Both rate limits are marked `audited: true`.
- The `dependsOn` comments record why each dependency exists, so keep them current when you add or remove one.
