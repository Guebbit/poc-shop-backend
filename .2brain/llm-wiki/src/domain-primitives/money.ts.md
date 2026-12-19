---
source: src/domain-primitives/money.ts
source_sha256: c40672af6cca65875a9729fa22c34a4a901203e297288d2541d51546d67cc256
context_sha256: 162ba2a79ee69679f9f4f6593b494f0dd60f34a8ee1e12993b9e7dd7c2036030
generated_at: 2026-12-19T10:54:08.340263+00:00
model: claude-code:claude-sonnet-5-5
---

# src/domain-primitives/money.ts

## Purpose
Defines `Money`, a branded integer type holding an amount in a currency's minor units. It also defines the conversions and arithmetic around it. Arithmetic between the boundaries runs in integers, so totals stay exact and order-independent. Decimal strings are used only at the edges, where amounts are read in and written out. The currency exponent comes from an ISO 4217 table pinned in the file, not from the runtime's `Intl` data.

## Key elements
- `Money`: `number & { brand }`. The brand is compile-time only. `NO_MONEY` is zero, the identity for sums.
- `asMoney` (private): the only constructor. It turns non-finite values and `-0` into 0.
- `ISO_4217_EXPONENTS` (private): table of exponents 0, 2, 3 and 4, with 2 as the default list. Withdrawn codes are absent.
- `isIso4217Code(code)`: true only if the code is in the table.
- `minorUnitExponent(currency)`: the currency's decimal places, falling back to 2 for codes not in the table.
- `toMinorUnits(value, currency)`: accepts `unknown`. Plain decimal text and `Decimal128` values are read digit by digit and rounded half-up past the exponent. Numbers are multiplied and rounded.
- `toDecimalString(amount, currency)`: writes padded decimal text at exactly the currency's places, such as `"19.90"`, `"1000"` JPY or `"1.500"` KWD. It uses `BigInt`, so there is no exponent notation and no float division.
- `padDecimal(value, currency)`: re-pads any amount to the currency's places. It composes `toMinorUnits` and `toDecimalString`.
- `formatMoney(locale, amount, currency)`: `Intl.NumberFormat` currency formatting, with fraction digits forced to the pinned exponent.
- `fitsCurrency(amount, currency)`: true if a plain decimal string has no non-zero digits past the currency's places. Trailing zeros are ignored.
- Arithmetic helpers:
  - `addMoney(...amounts)`
  - `subtractMoney`
  - `minMoney`
  - `scaleMoney(amount, count)`: multiplies by a whole count.
  - `averageMoney(amount, count)`: rounds half-up and returns `NO_MONEY` when `count <= 0`.
  - `scaleMoneyByRate(amount, rate)`: the one rate multiply, rounded half-up.
- `wholeCount(count)`: coerces anything to a finite rounded integer, or 0.

## Relationships
- **Docs:** `docs/understand/tactical-ddd.md` (referenced via `@see`), `docs/understand/tactical-ddd-money.md` and `docs/understand/domain-layer-folder.md` describe the Money pattern and where this primitive sits.
- **Persistence and config:** `src/infrastructure/persistence/money-field.ts` and `src/infrastructure/config/fields.ts` sit at the storage and config boundary. They are plausible users of the decimal-string and `Decimal128` conversion helpers, but the file itself does not show this.
- **Modules:** the cart (`src/modules/cart/services/checkout.ts`, `src/modules/cart/services/view.ts`), delivery (`src/modules/delivery/domain/rates.ts`) and invoicing (`src/modules/invoicing/domain/credit-shares.ts`, `src/modules/invoicing/domain/remainder.ts`, `src/modules/invoicing/emails.ts`, `src/modules/invoicing/presenter.ts`) files are neighbors in the dependency graph. They are the consumers of the arithmetic, formatting and conversion helpers. The invoicing emails and presenter most likely use `formatMoney`.
- **Tests:** the delivery unit and property tests (`src/modules/delivery/tests/unit/rates.test.ts`, `src/modules/delivery/tests/unit/rates.property.test.ts`, `src/modules/delivery/tests/unit/money-reconciliation.property.test.ts`) cover the money behavior around delivery rates.

## Notes
- `toMinorUnits` and `toDecimalString` both need the currency. Never assume a factor of 100.
- `minorUnitExponent` falls back to 2 for unknown codes. Use `isIso4217Code` to validate a code.
- The ISO table deliberately differs from `Intl`/CLDR for codes such as COP, HUF and IDR.
- `scaleMoneyByRate` uses `Math.round`, which rounds negative halves toward +∞. The code says this is harmless today because the amounts passed in are non-negative.
- Rounding is half-up everywhere. `scaleMoney` is exact and does not round.
