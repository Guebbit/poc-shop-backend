---
source: src/modules/orders/tests/unit/tax.test.ts
source_sha256: a54f0cb818aeb534b2edd1e150fce014af62331923f849cfae6fee7fa9fb7304
context_sha256: f55a121754e31a091fbc7a6f3962daf2e8504400a1d558df7cd3732187f91378
generated_at: 2026-12-19T11:50:06.916678+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/orders/tests/unit/tax.test.ts

## Purpose
Unit tests for `orderTaxBreakdown`, the pure arithmetic that turns frozen `price` and `taxRate` values into per-line and order-level VAT figures. Most cases price in EUR (2 decimals). A describe block at the end covers currency minor-unit exponents, using JPY (0 decimals) and KWD (3 decimals) against the same basket.

## Key elements
- `line(price, quantity, taxRate)`: builds a `TaxableLineItem` shaped like loosely typed aggregate output (`{ quantity, product: { price, taxRate } }`).
- `digitalLine(...)`: the same helper with `requiresShipping: false`, so the line carries no shipping apportionment.
- `describe` blocks (visible in this excerpt):
  - **No lines**: an empty order returns zeroed totals and empty `lines`, `taxSummary` and `shippingByRate`.
  - **Fully-VAT order**:
    - VAT is extracted from the gross line total (price × quantity). Examples: 19.90 at 22% gives tax 3.59 and net 16.31, and 10 × 2 at 20% gives tax 3.33.
    - A zero rate charges no tax.
    - `netTotal` and `taxTotal` equal the sums over the lines.
    - Each line's net plus tax equals its gross to the cent.
    - Amounts are never negative.
  - **Shipping, apportioned pro-rata by line value**:
    - Shipping tax is added to `taxTotal` only. It never changes a line's own `taxAmount` or `netAmount`.
    - Each line's share of shipping is taxed at that line's own rate.
    - A missing `shippingCost` gives the same result as `'0.00'`.
    - Shipping goes onto physical lines only. A digital-only order apportions nothing, so `shippingNetAmount` and `shippingTaxAmount` are `'0.00'`.
  - **Shipping when no shipped line has a value**:
    - Shipping is taxed as its own service at `standardRate` and added to that rate's row in `taxSummary` and in `shippingByRate`.
    - This holds even if the free item is in a reduced class.
    - A rate is never listed twice in `taxSummary`.
    - A basket with a paid shipped line is unaffected: shipping follows that line, not the standard rate.
- The file's header says the per-currency exponent block (JPY/KWD) comes last. That part is past the end of the excerpt.

## Relationships
- Imports `orderTaxBreakdown`, `lineTaxFromRateTotals` and the `TaxableLineItem` type from `src/modules/orders/domain/tax.ts`, which holds the implementation under test. The visible part of the file calls `orderTaxBreakdown` and uses `TaxableLineItem` for its helpers. `lineTaxFromRateTotals` is imported but not used in the visible part.

## Notes
- Tax is rounded once per line, not per unit, so line tax is not exactly linear in quantity. Expected values are hand-checked (for example `round(2000 × 0.2/1.2) = 333`).
- Some tests compare results to other `orderTaxBreakdown` calls, for example physical-only against digital-only baskets, or an undefined against a zero shipping cost. They don't use fixed literals.
- Tests rely on Jest-style globals (`describe`, `it`, `expect`) and have no explicit import for them.
