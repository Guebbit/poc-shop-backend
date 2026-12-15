---
source: shared/cases/money.cases.yaml
source_sha256: 7b7eeb2464979a97506f002ac7ef13387e6c4831efc56634cd66b6578b714fc1
context_sha256: 78f9017429df0a8f5bcaee5c39d20e3f5d348ecca07cdb074228a7dde1ea8069
generated_at: 2026-12-14T10:35:54.747803+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/money.cases.yaml

## Purpose

A shared, language-neutral table of test cases that pins down how money is handled: currency exponents, text and number conversion to minor units, formatting back to decimal text, fit checks, apportionment, and rate scaling. The header says both sides must read these cases the same way. The ISO 4217 exponent table itself lives in `money.ts`. This file records the expected behavior of that table, not the table.

## Key elements

Every entry under `cases:` is a flow-style map with a `name` and a `kind`. Each `kind` has its own input and expected-output fields:

- `exponent` (`currency` → `exponent`): decimal places for a currency. Unlisted codes get 2, and lowercase codes count as unlisted (`jpy` → 2). Exponent 0: JPY, KRW, ISK. Exponent 3: KWD, BHD, IQD. Exponent 4: CLF.
- `minor-text` (`value`, `currency` → `minor`): decimal text to minor units by moving digits, with no floats. It rounds half away from zero on the first dropped digit only, so `1.005` → 101 and `-19.995` → -2000. `-0` and `-0.00` give 0. Only plain `-?digits[.digits]` takes this path. `.5` and `1e3` are read as numbers. Non-numeric or empty text gives 0.
- `minor-number` (`value`, `currency` → `minor`): `round(value * 10^exponent)`, half toward +infinity. `-0.5` JPY → 0. NaN and ±Infinity → 0.
- `decimal` (`minor`, `currency` → `decimal`): minor units to API decimal text, padded to the currency's places (`0` EUR → `'0.00'`, negatives keep the sign).
- `fits` (`amount`, `currency` → `fits`): true if the text has no more places than the currency's minor unit. `'NaN'` and `'Infinity'` never fit.
- `apportion` (`total`, `weights` → `shares`): floors each share, then gives the leftover to the largest weight (the first on a tie). All-zero weights, a zero total, or empty weights give all zeros or an empty list.
- `scale-by-rate` (`amount`, `rate` → `result`): `round(amount * rate)`, half toward +infinity (`-505 × 0.5` → -252). A NaN rate gives 0.

## Relationships

`docs/reference/permission-vocabulary.md` is the only listed neighbor. Nothing in this file refers to it, and no interaction is visible from the content.

## Notes

- Several currencies deliberately differ from CLDR/`Intl`. HUF, IDR, COP, PKR, LBP, MGA and MRU use 2, and IQD uses 3 where CLDR says 0. The case list only exercises HUF, IDR, IQD, MGA and MRU. COP, PKR and LBP appear in the header comment only.
- The two rounding rules differ on purpose. Text rounds half away from zero, while numbers and rates round half toward +infinity. That is why negative halves diverge: `-19.995` text → -2000, but `-0.5` JPY number → 0.
- The file uses 4-space indentation and mixes single-line and multi-line flow maps. Special numeric values (`NaN`, `Infinity`) are written as bare YAML scalars.
