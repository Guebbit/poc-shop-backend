---
source: tests/unit/domain-primitives/money-min.test.ts
source_sha256: 5bfca827be1dd37ee97d5fdb6f3dd862d483203dc3d6c7f15e4044334a4314c8
context_sha256: e9576d90be1b25d5be9c6079d20170cb5eaf3ba5b7d5e60e3a595751a8a0e009
generated_at: 2026-12-14T16:10:45.353673+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/domain-primitives/money-min.test.ts

## Purpose
Unit tests for `minMoney` from the money domain primitive. The file's header comment describes `minMoney` as returning the smaller of some amounts, typed as `Money`, with no cast needed at the call site.

## Key elements
- `describe('minMoney')` contains two tests:
  - **"answers the smallest amount"**: builds `small` (2.5 EUR) and `big` (10 EUR) with `toMinorUnits`. It asserts that `minMoney(big, small)`, `minMoney(small, big)` and `minMoney(big, big, small)` all return `small`. The assertions use `toBe`, so the result must be the same value as `small`. This checks that argument order doesn't matter and that more than two arguments are accepted.
  - **"answers the amount itself when it is the only one"**: asserts that `minMoney(only)` with a single 7 EUR amount returns `only`.

## Relationships
- Imports `minMoney` and `toMinorUnits` from `@domain-primitives/money` (`src/domain-primitives/money.ts`). `toMinorUnits(amount, currency)` creates the `Money` fixtures, and `minMoney` is the function under test.

## Notes
- All fixtures use the same currency (EUR). The tests don't cover mixed currencies, an empty argument list, or equal-valued but distinct amounts.
- `describe` and `it` are used without imports, so they come from the test runner's globals.
