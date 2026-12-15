---
source: src/modules/cart/tests/unit/domain-rules.test.ts
source_sha256: 7388d17c27917e7ed4c1bfef9b09059746f1eed3ef01ec4fa2955e2c2df8018b
context_sha256: 1a313d87deb4ed1d5136153653934450320269880fabc5f8a91a8a791e867780
generated_at: 2026-12-14T12:27:09.869488+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/unit/domain-rules.test.ts

## Purpose
Unit tests for the pure cart domain rules in `src/modules/cart/domain/rules.ts`. They run with no mocks and no database. Mapping a verdict to an HTTP status is tested elsewhere, in `service.test.ts`.

## Key elements
- **`line(quantity, available?)`**: helper that builds a `CartLineCandidate` whose product already carries a computed `available` count. If `available` is omitted, the product is `{}`.
- **`preorder(quantity, available)`**: helper that builds a preorder line (`productId: 'p-pre'`, title "Coming soon"). Its `available` is what remains of the preorder allowance.
- **`shipped(requiresShipping?)`**: helper that builds a joined line for the shipping tests.
- **`describe('evaluateCheckout')`** covers these cases:
  - An empty cart returns `{ ok: false, reason: 'empty' }`.
  - A cart whose lines all fit returns `{ ok: true }`. This includes a line taking exactly the last units, and a preorder within its allowance.
  - A `null` or `undefined` product, or a hidden (`active: false`) or soft-deleted (`deletedAt`) product, returns `product-unavailable`. A hidden or soft-deleted product is named by its title. A `null` or `undefined` one has `title: undefined`.
  - A requested quantity above `available` returns `insufficient-stock`. Each shortfall has `productId`, `title`, `requested` and `quantityAvailable`.
  - An off-sale product (`purchasable: false`) is reported as `insufficient-stock` with `quantityAvailable: 0`, whatever `available` says.
  - A line whose units are all reserved (`available: 0`) is refused.
  - A missing `available` is treated as nothing to sell, so the line is refused.
  - An unresolved product is reported before a stock shortfall.
  - A hidden off-sale product is reported as `product-unavailable`, not as a stock refusal.
- **`describe('basketWeight')`**: sums weight × quantity across lines. A missing weight or a null product counts as 0, and an empty basket gives 0.
- **`describe('evaluateShippingRequirement')`**: takes lines, an optional method (`{ requiresAddress }`) and a has-address flag. Results:
  - A digital-only basket (`requiresShipping: false`) returns `ok`.
  - A physical basket with no method returns `method-required`.
  - A method that needs an address, with none given, returns `address-required`.
  - A method that needs no address returns `ok`.
  - An address-requiring method with an address returns `ok`.
  - A single physical line among digital ones is enough to require a method.

## Relationships
Imports `evaluateCheckout`, `basketWeight`, `evaluateShippingRequirement` and the `CartLineCandidate` type from `src/modules/cart/domain/rules.ts` (`../../domain/rules`), and exercises them directly. The comments say the caller resolves `available` via `@modules/products`'s `availableStock` before calling `evaluateCheckout`. The tests supply `available` as a precomputed value instead.

## Notes
- A missing `available` means refuse, not unconstrained. This is deliberate: not knowing the count is treated as nothing to sell.
- The `null` product case matches a hard-deleted product, which the catalogue join resolves to `null`. Inactive and soft-deleted products still join, so their titles can be named in the refusal.
- The checks run in this order: unresolved or hidden product (`product-unavailable`), then stock (`insufficient-stock`). A hidden product wins over an off-sale one.
- The reservation model means `available` is the count a customer can buy, after holds. It is not the warehouse count.
