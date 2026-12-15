---
source: src/domain-primitives/money.ts
source_sha256: c40672af6cca65875a9729fa22c34a4a901203e297288d2541d51546d67cc256
context_sha256: 50ace550f1a3a05f6c01f9a536282108955bec1061c5c93adca152f996f97001
generated_at: 2026-12-14T10:45:18.586549+00:00
model: claude-code:claude-sonnet-5-5
---

# src/domain-primitives/money.ts

## Purpose
Defines `Money`, a branded integer type holding an amount in a currency's minor units, along with the helpers to convert it to and from decimal text and to do arithmetic on it. The API contract publishes decimal strings, but all arithmetic between the boundaries runs in integers, so totals stay exact and independent of the order of operations. Minor-unit exponents come from a table pinned in the repo rather than from `Intl`, because a currency's minor unit is not always a hundredth (JPY has none, KWD has a thousandth).

## Key elements
- `Money`: a `number & { brand }` type. The brand exists only at compile time, so at runtime it is a plain integer. `toDecimalString` is the intended way back out.
- `NO_MONEY`: zero, the identity that `addMoney` folds from.
- `asMoney` (private): the single internal constructor. It maps non-finite values and `-0` to `0`.
- `ISO_4217_EXPONENTS` (private): the pinned exponent table. Exponent 2 is the default; separate lists cover 0, 3 and 4 (CLF, UYW). Withdrawn codes are absent.
- `isIso4217Code(code)`: a table-membership check. It does not fall back to a default.
- `minorUnitExponent(currency)`: the number of decimal places for a currency. A code not in the table gets 2.
- `toMinorUnits(value, currency)`: reads an `unknown` value as `Money`. Plain decimal text (a string or `Decimal128`) is read by moving digits, with half-up rounding on the first dropped digit. A `number` is multiplied and rounded.
- `toDecimalString(amount, currency)`: writes `Money` as plain decimal text at exactly the currency's places, for example `"19.90"`, `"1000"` or `"1.500"`. It uses `BigInt`, so large values never switch to exponent notation.
- `padDecimal(value, currency)`: re-spells any amount at the currency's places, by calling `toMinorUnits` and then `toDecimalString`.
- `formatMoney(locale, amount, currency)`: locale-aware currency formatting through `Intl.NumberFormat`, with the fraction digits taken from the pinned table.
- `fitsCurrency(amount, currency)`: true when plain decimal text has no non-zero digits past the currency's places. It is the check that keeps what is stored equal to what is charged.
- `addMoney`, `subtractMoney`, `minMoney`: exact integer arithmetic and minimum.
- `wholeCount(count)`: reads a count as a finite whole number, defaulting to 0.
- `scaleMoney(amount, count)`: multiplies an amount by a whole count.
- `averageMoney(amount, count)`: divides and rounds half-up. It returns `NO_MONEY` when `count` is not positive.
- `scaleMoneyByRate(amount, rate)`: applies a fractional rate and rounds half-up. This is the one place a rate multiply rounds.

## Relationships
The neighbor list gives only paths, not the imports, so the details below are limited to what the paths and this file's own comments indicate.
- `src/infrastructure/persistence/money-field.ts` and `src/infrastructure/config/fields.ts` are on the persistence and config side. The file's comments describe stored `Decimal128` values and aggregate output being read through `toMinorUnits`.
- `src/modules/cart/services/checkout.ts` and `view.ts`, `src/modules/delivery/domain/rates.ts`, `src/modules/invoicing/domain/credit-shares.ts`, `remainder.ts`, `emails.ts`, `presenter.ts` and `src/modules/invoicing/services/stats.ts`, and `src/modules/orders/domain/tax.ts` are domain and service code that depend on this module for money arithmetic and formatting.
- The delivery unit and property tests (`rates.test.ts`, `rates.property.test.ts`, `money-reconciliation.property.test.ts`) exercise it.
- `docs/understand/defences/business-logic.md` is related documentation.

## Notes
- Callers must pass the currency to every conversion, because the scale factor depends on it.
- `minorUnitExponent` defaults unknown codes to 2. Use `isIso4217Code` to reject unknown codes.
- Rounding is half-up through `Math.round`, which rounds negative halves toward +∞. The source says this is harmless today because the amounts passed to `scaleMoneyByRate` are all `min: 0`. It should be revisited if a share of a negative amount is ever needed.
- The table is deliberately independent of `Intl`/CLDR, which reports 0 decimals for several currencies where ISO 4217 says 2. `formatMoney` therefore overrides the min and max fraction digits, so mails and the ledger agree on scale.
- `formatMoney` casts its `amount` to a template-literal type. Its comment says the value is already numeric text, validated either by the OpenAPI `DecimalAmount` pattern or produced by `toDecimalString`.
