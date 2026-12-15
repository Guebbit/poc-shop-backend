---
source: src/modules/cart/domain/merge.ts
source_sha256: 53bf0bb9553c6d11648cf76004cadd22f1357a9a7881a2b8b7b0c168b3450b87
context_sha256: eaec16c7ff5dd1a67a37aae19f9f3c4de99949193e646a370efa2aa4da530535
generated_at: 2026-12-14T12:18:18.981740+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/domain/merge.ts

## Purpose
Pure cart-merge rule. For one guest line, it decides how many units to add to the cart, given what the cart already holds, whether the product is listed, and the stock available. The line cap and stock limit are passed in as inputs, so the domain layer never reaches the catalogue or the model.

## Key elements
- `MergeLineFacts` (interface): inputs for one line.
  - `requested`: units the guest line asks for.
  - `held`: units the cart already holds of the product.
  - `listed`: whether the product is publicly visible.
  - `lineMax`: per-line ceiling.
  - `lines` and `maxLines`: current line count and the most lines a cart may hold.
  - `quantityAvailable`: how many can be bought now. `undefined` means no limit.
- `MergePlan` (interface): the verdict.
  - `add`: units to add. `0` writes nothing.
  - `reason?`: a `MergeLineReason`.
  - `stock?`: `{ code: StockWarningCode; wanted }`, set when stock held the line back.
- `planMergeLine(facts)`: the only function. It returns a `MergePlan`.

## Relationships
- `./stock`: supplies `clampToStock` and the `StockWarningCode` type. `planMergeLine` calls `clampToStock(target, held, quantityAvailable)` after applying the per-line ceiling.
- `@types` (`src/types/index.ts`): supplies the `MergeLineReason` type.
- `src/modules/cart/services/merge.ts`: the service layer, a sibling of this file. Its code isn't shown here, so the exact call isn't documented. The rule takes the catalogue-derived values (`listed`, `lineMax`, `quantityAvailable`, cart counts) as plain inputs, which suggests a caller outside the domain layer supplies them.
- `src/modules/cart/tests/unit/merge-rule.test.ts`: a unit test file named for this rule.
- `src/modules/cart/domain/index.ts`: a sibling in the domain folder. This file doesn't show how it is exported there.

## Notes
- Decision order inside `planMergeLine`:
  1. Not listed gives `{ add: 0, reason: 'removed' }`. A deleted or hidden product takes no line. A product that is merely off sale still counts as listed.
  2. A new product (`held === 0`) when `lines >= maxLines` gives `{ add: 0, reason: 'cart_full' }`.
  3. Otherwise `target = min(held + requested, lineMax)`, then it is clamped to stock.
- Reason priority is `removed`, then `cart_full`, then `capped`, then `summed`.
  - `capped` means the shopper got less than they asked for.
  - `summed` means the line was added to an existing one. It is context only.
  - A plain new line with no limits has no reason.
- When stock alone leaves `add === 0`, no `reason` is returned. Only `stock` is set, because the warning already explains it.
- `stock.wanted` is the post-ceiling `target`, not the raw `held + requested`.
- A line already above the available quantity is never lowered by a merge. The doc comment says this and the code does not otherwise reduce `held`.
- The doc comment describes the result as what `POST /cart/items` would add, no more and no more than can be bought.
- Callers are expected to warn when `stock` is present.
