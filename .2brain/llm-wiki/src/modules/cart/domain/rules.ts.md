---
source: src/modules/cart/domain/rules.ts
source_sha256: d28eb9d1d51a1c1cda2426564cbe04b937f66931eb2b842208d80059fc0604fe
context_sha256: 757292329bc8266f88d9bc29248cb18eb573d56cc90d4d9309bea1e0430e3574
generated_at: 2026-12-14T12:18:35.233217+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/domain/rules.ts

## Purpose
Pure cart rules for the domain layer: data in, verdict out, with no status codes or i18n. `services/` maps the verdicts to responses. The file decides whether a cart may check out, and it computes basket weight and shipping requirements.

## Key elements
- `CartLineCandidate`: input shape for a cart line. `product: null` means the product was hard-deleted. Soft-deleted or deactivated products still resolve, with `active` and `deletedAt` set. `available` is computed by the caller, and an absent value reads as zero.
- `UnavailableCartLine`: a refused line with `productId` and an optional `title`. The title is absent for hard-deleted products.
- `CheckoutShortfall`: a line the cart can't check out. It holds `productId`, `title`, `requested` and `quantityAvailable`, where `quantityAvailable` is 0 for sold-out or off-sale products.
- `WeighedCartLine`: minimal line shape (`quantity`, `product.weight`, `product.requiresShipping`) for the weight and shipping helpers.
- `basketWeight(lines)`: total weight in grams. It sums `weight * quantity` over shipped lines only, and absent weight or quantity counts as 0.
- `needsShipping(lines)`: `true` if any line ships.
- `evaluateShippingRequirement(lines, method, hasAddress)`: returns a `ShippingRequirementVerdict`. A digital-only basket returns ok. Otherwise a missing method gives `method-required`, and a method with `requiresAddress` but no address gives `address-required`.
- `evaluateCheckout(lines)`: returns a `CheckoutVerdict`. Checks run in this order:
  1. An empty cart returns `empty`.
  2. Lines judged `removed` return `product-unavailable`, listing every such line.
  3. Other non-buyable lines return `insufficient-stock`, with a `shortfalls` list.
  4. Otherwise it returns ok.
- `CheckoutVerdict`: the union of those outcomes. Reasons are named strings because the checkout-failure analytics event reports them verbatim.

## Relationships
- `src/modules/cart/domain/availability.ts`: `evaluateCheckout` calls `lineAvailability` per line and uses `isBuyable` on the result. The cart view and merge share this rule.
- `src/modules/cart/services/checkout.ts`: uses these rules. It enforces the weight limit of the chosen delivery method with `basketWeight`.
- `src/modules/cart/services/view.ts`: `readCartLines` writes the joined lines, including `product: null` for hard-deleted products, that the rules consume.
- `src/modules/cart/services/items.ts`: a neighbor in the dependency graph, so it presumably uses these rules. The file content doesn't show how.
- `src/modules/cart/domain/index.ts`: a neighbor in the dependency graph, presumably the domain barrel. The file content doesn't show the link.
- `src/modules/cart/tests/unit/domain-rules.test.ts` and `src/modules/cart/tests/unit/stock-rule.test.ts`: unit tests for these rules.

## Notes
- The domain layer may not import sibling modules, which is why `available` is passed in. The comments cite `@modules/products`' `availableStock` as the source.
- `evaluateCheckout` is only the pre-flight check. The concurrency-safe check is `inventory`'s conditional reserve, which re-checks the same rule inside the write.
- It compares against availability, not units on hand.
- It deliberately mirrors `orders`' `checkOrderLines` without sharing code, because a cart is a draft and an order is a commitment.
- `basketWeight` is also used to filter `GET /delivery/methods`, where the result is advisory.
- `requiresShipping` absent counts as shipped, which is the schema default.
- A missing `productId` becomes `''` in refusal lines.
