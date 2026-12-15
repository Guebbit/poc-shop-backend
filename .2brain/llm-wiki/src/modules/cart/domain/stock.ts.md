---
source: src/modules/cart/domain/stock.ts
source_sha256: 5b82acaac551708511b5068e741a164a7a8568c70e74b7e5526644811a082173
context_sha256: b908d649e7b9c118be851eb16a7c18aaf574f9dee3f438a6e4ccee6a186b479d
generated_at: 2026-12-14T12:18:42.689337+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/domain/stock.ts

## Purpose
Pure stock rules for the cart: whether a line's quantity fits what can be bought, how far a write is clamped when it doesn't, and how many units of a line ship later. Checkout's pre-flight (which refuses), the cart writes and the merge (which clamp) all share these rules so they cannot disagree. `quantityAvailable` is supplied by the service layer; this layer reaches no sibling module.

## Key elements
- `StockWarningCode`: `'MERCHANDISE_NOT_ENOUGH_STOCK' | 'MERCHANDISE_OUT_OF_STOCK'`, Shopify's `CartWarning` codes.
- `StockClamp`: result of a clamp: `quantity` (what the line holds after the write) and an optional `code`, absent when the write landed as asked.
- `fitsStock(quantity, available)`: `true` when `quantity <= (available ?? 0)`. Equal fits. `null` or `undefined` availability counts as 0, so nothing fits.
- `clampToStock(wanted, held, quantityAvailable)`: returns `{ quantity, code? }`.
  - `undefined` availability means no limit, so the result is `wanted`.
  - Otherwise `quantity = min(wanted, max(held, quantityAvailable))`.
  - When that is below `wanted`, the code is `MERCHANDISE_OUT_OF_STOCK` if `quantityAvailable === 0`, else `MERCHANDISE_NOT_ENOUGH_STOCK`.
- `ShipsLaterFacts`: input shape with `preorder`, `backorder`, `shelf` and `quantity`.
- `unitsShippingLater(facts)`: for a preorder, all of `quantity`. For a backorder, `max(0, quantity - shelf)` (Magento's `qty_backordered`). Otherwise none. Returns `undefined` instead of `0`, so the line carries no field.

## Relationships
The neighbor list gives no import or call details beyond what the file's own comments say. Those comments name three callers of these rules (checkout's pre-flight, the cart writes and the merge) and say `quantityAvailable` comes from the service layer, which reads inventory's availability.
- `src/modules/cart/tests/unit/stock-rule.test.ts` is listed as a neighbor and is presumably the unit test for these rules.
- `src/modules/cart/domain/availability.ts`, `src/modules/cart/domain/index.ts`, `src/modules/cart/domain/merge.ts`, `src/modules/cart/services/clamp.ts` and `src/modules/cart/services/view.ts` are graph neighbors. The file's content does not show how it interacts with them.

## Notes
- `fitsStock` and `clampToStock` treat missing availability differently. `fitsStock` treats unknown (`null` or `undefined`) as zero, while `clampToStock` treats `undefined` as unlimited.
- `clampToStock` never lowers a line that already holds more than is available. The ceiling is `max(held, quantityAvailable)`, so lowering stays allowed and raising stops at the held quantity.
- `wanted` is expected to be already within the per-line ceiling.
- The file's `@see` points to `docs/modules/cart.md#stock-checked-in-three-places`.
