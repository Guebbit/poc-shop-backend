---
source: src/modules/cart/domain/index.ts
source_sha256: 8c106afe1ecf29f5740417e25d94f6f38ab472f22b4f1ccd2d1933d3778fd902
context_sha256: 6461c7a671be7f88608b4dc8730480246a048d17d1bee59479a7740ab538ca28
generated_at: 2026-12-14T12:18:10.997571+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/domain/index.ts

## Purpose
Public entry point (barrel) for the cart module's domain layer. It re-exports the pure business rules and their associated types from the sibling domain files. Its module doc states that this layer is "pure rules, lint-guaranteed framework-free", and it points to `docs/understand/domain-layer.md#the-rule-enforced-by-lint`.

## Key elements
This file defines no logic of its own. It only re-exports.

- **From `./rules`**
  - Functions: `evaluateCheckout`, `basketWeight`, `needsShipping`, `evaluateShippingRequirement`.
  - Types: `CheckoutShortfall`, `CheckoutVerdict`, `UnavailableCartLine`, `ShippingRequirementVerdict`.
- **From `./merge`**
  - Function: `planMergeLine`.
  - Types: `MergeLineFacts`, `MergePlan`.
- **From `./stock`**
  - Functions: `fitsStock`, `clampToStock`, `unitsShippingLater`.
  - Types: `ShipsLaterFacts`, `StockClamp`, `StockWarningCode`.
- **From `./availability`**
  - Functions: `lineAvailability`, `isBuyable`.
  - Types: `AvailabilityFacts`, `AvailabilityProduct`, `LineAvailability`.

## Relationships
- **Re-exports from** `rules.ts`, `merge.ts`, `stock.ts` and `availability.ts` in the same directory. Each is the source of the names listed above.
- **Neighbors in `src/modules/cart/`:** `src/modules/cart/index.ts`, the `services/` files (`checkout.ts`, `clamp.ts`, `items.ts`, `merge.ts`, `preorder.ts`, `view.ts`) and the unit tests (`line-availability.test.ts`, `merge-rule.test.ts`, `stock-rule.test.ts`) are linked to this file in the dependency graph. They are presumably consumers of this barrel. The file content itself does not show how they use it.

## Notes
- Types are re-exported with `export type`, so they are erased at compile time and add no runtime exports.
- When a new domain rule is added, it has to be exported here to be part of the layer's public surface.
