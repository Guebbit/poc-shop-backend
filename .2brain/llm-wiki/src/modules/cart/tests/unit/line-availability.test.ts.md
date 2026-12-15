---
source: src/modules/cart/tests/unit/line-availability.test.ts
source_sha256: ff8935e443785b75a4f8e39c784e77d357d25b7772b60c7f4085e33fe901ce68
context_sha256: 8fba19d611ed8affda54e5e14639ef336552961a68603f4bd5d8c7deefaeec71
generated_at: 2026-12-14T12:27:22.467916+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/cart/tests/unit/line-availability.test.ts

## Purpose
Unit tests for the cart domain's `lineAvailability` precedence rule and the `isBuyable` predicate. The rule is the cart's internal logic behind checkout's refusal to proceed. The suite covers every row of the precedence table with pure inputs: no mocks and no database.

## Key elements
- `LIVE`: base product fixture (`active: true`, `purchasable: true`). Most cases spread it and change one field.
- `describe('lineAvailability')`: a table-driven `it.each` of `[label, AvailabilityFacts, expected state]`. It asserts `lineAvailability(facts)` equals the expected state. The cases cover:
  - **`removed`**: a null or undefined product, a soft-deleted product (`deletedAt`), and a hidden product (`active: false`), including one that is also off sale. A hidden preorder is also `removed`.
  - **`unavailable`**: an off-sale product (`purchasable: false`), whether or not stock is left.
  - **`out_of_stock`**: `available` of 0 or undefined (no level row), including a preorder whose allowance is full.
  - **`insufficient_stock`**: the line wants more than `available`.
  - **`in_stock`**: the line wants exactly or less than `available`. A product with no flags set (`product: {}`) also counts as in stock.
  - **`preorder`**: the preorder allowance covers the line. `shelf` is ignored.
  - **`backorder`**: a `backorder: true` product where `shelf` covers only part of the line, or is empty but `available` has room. Unlimited (`Infinity`) availability also gives `backorder`.
  - A backorder product whose `shelf` covers the whole line is `in_stock`. If shelf plus room fall short, the result is `insufficient_stock`. If neither exists, it is `out_of_stock`.
- `describe('isBuyable')`: `in_stock`, `preorder` and `backorder` return `true`. `insufficient_stock`, `out_of_stock`, `unavailable` and `removed` return `false`.

## Relationships
- Imports `isBuyable`, `lineAvailability` and the `AvailabilityFacts` type from `../../domain`, which is `src/modules/cart/domain/index.ts`. The implementation is presumably in `src/modules/cart/domain/availability.ts`, a neighbor in the dependency graph. The test never imports it directly.

## Notes
- Precedence shown by the cases: removed (missing, deleted or hidden) beats unavailable (off sale), which beats stock-based states. Hidden wins even over preorder.
- Product flags `preorder` and `backorder` change how `available` is read. For a preorder it is the allowance. For a backorder product, `shelf` is the on-hand part and `available` includes the room beyond it.
- Absent `available` is treated as `out_of_stock`.
