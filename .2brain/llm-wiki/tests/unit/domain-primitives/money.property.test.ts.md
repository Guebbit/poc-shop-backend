---
source: tests/unit/domain-primitives/money.property.test.ts
source_sha256: f93045093d6f5a29e2e3acb3bc4a0775e33ddca32eea38982706e34108456e0e
context_sha256: 1afd3cca8123967fc85fd0808e9ad33a19d471a7bc569d04b36c65b1bad146e0
generated_at: 2026-12-14T16:11:02.929095+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/domain-primitives/money.property.test.ts

## Purpose
Property-based tests (fast-check, seeded) for `src/domain-primitives/money.ts`. They check the `Money` module's claim that no monetary arithmetic can yield `NaN`, `Infinity` or a fraction of a minor unit, for any input. The arbitraries are deliberately hostile. Counterexamples found are meant to be copied back as ordinary `it()` cases. Most tests use EUR (2 decimals), and a dedicated block covers per-currency minor-unit exponents (JPY 0, KWD 3).

## Key elements
- `RUN`: shared fast-check config with a fixed seed (`20_260_819`), `numRuns: PROPERTY_RUNS` and `endOnFailure: true`.
- `asMoney(n)`: casts a literal integer to the branded `Money` type, for hand-verified values only.
- `EUR`: the default 2-decimal currency code.
- `anything()`: hostile arbitrary mixing doubles, integers, strings, booleans, `null`, `undefined`, `±Number.MAX_VALUE` and `'1e400'`.
- `realisticPrice()`: doubles from 0 to 1e6, with no NaN and no infinities.
- `money()`: arbitrary `Money` built via `toMinorUnits(n / 100, EUR)`. It is defined mid-file, just before the `subtractMoney` tests.
- Describe blocks covering:
  - `toMinorUnits` totality: always a finite integer, junk becomes `NO_MONEY`, and overflow is dropped.
  - `toMinorUnits` ↔ `toDecimalString`: round trip to within half a cent, exactly two decimals, and idempotent.
  - Per-currency exponents:
    - JPY, KWD and an unknown code (which falls back to 2 places).
    - Table-driven ISO 4217 checks for HUF, IDR, COP, PKR, LBP and IQD, where the pinned table is preferred over `Intl`/CLDR digits.
    - `minorUnitExponent` for JPY, ISK, EUR, KWD, BHD and CLF.
  - Decimal-text parsing:
    - Digit-by-digit with no float step.
    - Half-up rounding that keeps the sign.
    - Exponent notation handled via the numeric path.
  - `fitsCurrency`: accepts amounts within the currency's places, and rejects extra places and non-finite values.
  - `addMoney`: exact, associative and order-independent. It returns `NO_MONEY` when empty and stays finite on hostile terms.
  - `scaleMoney`: agrees with repeated addition, gives zero for a zero count, and stays finite for any count.
  - `wholeCount`: always an integer, and leaves genuine counts unchanged.
  - `subtractMoney`: exact integer subtraction, and adding the subtrahend back reconstructs the minuend.
  - `scaleMoneyByRate`: the block starts with "returns a finite integer for any rate at all".

## Relationships
- Imports `addMoney`, `apportion`, `fitsCurrency`, `minorUnitExponent`, `NO_MONEY`, `scaleMoney`, `scaleMoneyByRate`, `subtractMoney`, `toDecimalString`, `toMinorUnits`, `wholeCount` and the `Money` type from `@domain-primitives/money` (`src/domain-primitives/money.ts`). This is the only code under test.
- Imports `PROPERTY_RUNS` from `@tests/knobs` (`tests/support/knobs.ts`). It sets the run count, which the file comment says is controlled by `TEST_PROPERTY_RUNS`.

## Notes
- The seed is fixed so failures reproduce.
- `Money` is a brand with no public constructor, so tests either go through `toMinorUnits` or use `asMoney`.
- The overflow test exists because `Number.MAX_VALUE` is finite but its minor-unit value is not.
- The test titled "never confuses two currencies…" says it covers the bug where the same raw minor-unit integer must decode differently per currency. For example, 1990 decodes to `19.90` in EUR, `1990` in JPY and `1.990` in KWD.
- `apportion` is imported, but its tests fall in the part of the file not shown here.
