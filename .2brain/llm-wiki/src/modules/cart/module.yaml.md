---
source: src/modules/cart/module.yaml
source_sha256: 44b273181439594aa4ee90bf81ffebef1760501c5247b34c7ad1d697ce911a85
context_sha256: 0416facaff233117e141ff58604a48bafd90772dceef94951340ff8527f7932c
generated_at: 2026-12-19T11:23:02.023269+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/module.yaml

## Purpose
Declarative manifest for the `cart` module. It describes the module's summary ("One document per user, and checkout, the transaction the whole shop turns on."), its subdomain (`core`), its tag (`tier:shop`), the modules it depends on, and the rate limits applied to its endpoints.

## Key elements
- **`summary` / `subdomain` / `tags`**: Metadata. The subdomain is `core` and the tag is `tier:shop`.
- **`dependsOn`**: Declares eight module dependencies:
  - `addresses`: the checkout's delivery address.
  - `delivery`: shipping price, pure functions.
  - `inventory`: how much can be sold, read from the ledger.
  - `orders`: `placeOrder`, the one function every order is written through.
  - `payments`: `listPaymentMethods`, used to validate the requested method.
  - `products`: prices and availability.
  - `shop`: the currency and the countries the shop ships to.
  - `users`: the buyer.
- **`rateLimits.checkout`**:
  - Name: "Checkouts attempted". Namespace: `checkout`.
  - Env var: `NODE_CHECKOUT_RATE_LIMIT_MAX`. Default max: 10. `windowMs: shared`.
  - Covers `POST /cart/checkout`, keyed on the account rather than the address.
  - `audited: true`.
- **`rateLimits.cartMerge`**:
  - Name: "Cart merges". Namespace: `cart-merge`.
  - Env var: `NODE_CART_MERGE_RATE_LIMIT_MAX`. Default max: 10. `windowMs: shared`.
  - Covers `POST /cart/merge`, which takes up to 100 lines per call. Every request counts.
  - `audited: true`.

## Relationships
- `src/modules/cart/module.ts` and `src/modules/cart/openapi.yaml` sit next to this file in the cart module. The rate limits and the `POST /cart/checkout` and `POST /cart/merge` routes named here concern the same module. This file doesn't show how they are wired together.
- `dependsOn` links the cart to the `addresses`, `delivery`, `inventory`, `orders`, `payments`, `products`, `shop` and `users` modules.

## Notes
- The checkout limit is keyed on the account. The stated reason is that an address-keyed budget would let one signed-in account behind a shared address starve other callers on that address.
- Each placed order holds stock and writes an order, a mail and a cache wipe. The `bounds` text gives this as the cost that the checkout limit protects.
- Both limits have a default of 10 and can be overridden through their environment variables.
