---
source: tests/cross-cutting/money-conformance.test.ts
source_sha256: 74dcb9336037702a33c5ff401e40cee8dfcb2746554d860d74ff4fdffc3af787
context_sha256: 1c57293b4f1e5c6f8a4ea55fe9817308a3ec5cc95abf79971d5a94cb5a85f045
generated_at: 2026-12-14T15:26:37.145261+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/money-conformance.test.ts

## Purpose
Runs the shared money test cases in `shared/cases/money.cases.yaml` against `src/domain-primitives/money.ts`. The PHP twin's money arithmetic must answer these cases identically, so the YAML file is the common contract between the two implementations. The ISO 4217 table stays in `money.ts`, not here.

## Key elements
- `numeric`: zod schema accepting a number or the strings `'NaN'`, `'Infinity'`, `'-Infinity'` (which YAML cannot always carry as numbers), transformed with `Number`.
- `minor`: zod schema for an integer count of minor units.
- `moneyCase`: zod discriminated union on `kind`, built by extending `caseBase`. Each variant selects the function under test:
  - `exponent`: `minorUnitExponent(currency)` returns `exponent`.
  - `minor-text` and `minor-number`: `toMinorUnits(value, currency)` returns `minor`. The value is a string for the former and a `numeric` for the latter.
  - `decimal`: `toDecimalString(minor, currency)` returns `decimal`.
  - `fits`: `fitsCurrency(amount, currency)` returns the boolean `fits`.
  - `apportion`: `apportion(total, weights)` returns `shares`.
  - `scale-by-rate`: `scaleMoneyByRate(amount, rate)` returns `result`.
- `asMoney`: casts a plain integer from the cases file to the branded `Money` type.
- `describeCases('money', moneyCase, ...)`: registers the cases. The callback switches on `one.kind` and makes the matching `expect` assertion.

## Relationships
- `src/domain-primitives/money.ts`: the code under test. The file imports `apportion`, `fitsCurrency`, `minorUnitExponent`, `toDecimalString`, `toMinorUnits`, `scaleMoneyByRate` and the `Money` type from it.
- `tests/support/cases.ts`: imported as `@tests/cases`. It supplies `caseBase` (the base schema each case variant extends) and `describeCases` (the harness that drives the cases through the test callback).

## Notes
- `toBe` uses `Object.is`, so a negative zero from `toMinorUnits` would fail against a plain `0` in the cases file.
- `apportion` results are compared with `toEqual`. The other kinds use `toBe`.
- The cases file is assumed to hold minor units, so branding with `asMoney` is unchecked.
