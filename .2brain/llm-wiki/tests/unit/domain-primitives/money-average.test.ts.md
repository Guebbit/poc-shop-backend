---
source: tests/unit/domain-primitives/money-average.test.ts
source_sha256: 0a51f592dd17d5758d82bbf523154b459ecb2403f3f143d3270c88acaee108a7
context_sha256: e9576d90be1b25d5be9c6079d20170cb5eaf3ba5b7d5e60e3a595751a8a0e009
generated_at: 2026-12-14T16:10:41.505097+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/domain-primitives/money-average.test.ts

## Purpose
Unit tests for `averageMoney` from the money domain primitive. They cover two behaviors: rounding the per-order average to a whole minor unit (half-up), and returning "no money" when there are no orders instead of dividing by zero.

## Key elements
- `describe('averageMoney')` — the single test suite, with two cases:
  - **Even share and half-up rounding** — checks `averageMoney(10 EUR, 4)` equals 2.50 EUR, `averageMoney(10 EUR, 3)` equals 3.33 EUR, and `averageMoney(0.05 EUR, 2)` equals 0.03 EUR. The last one rounds a 2.5-cent result up to 3 cents.
  - **Empty case** — `averageMoney(10 EUR, 0)` equals `NO_MONEY`.
- Imports `NO_MONEY`, `averageMoney` and `toMinorUnits` from `@domain-primitives/money`.

## Relationships
- Tests `src/domain-primitives/money.ts`, imported through the `@domain-primitives/money` path alias.
- Uses `toMinorUnits(amount, 'EUR')` to build both the inputs and the expected values.
- Uses the `NO_MONEY` constant as the expected result for a zero count.

## Notes
- Assertions use `toBe`, so amounts are compared as primitive values (minor-unit values), not as objects.
- Every case uses EUR. No other currencies are tested.
