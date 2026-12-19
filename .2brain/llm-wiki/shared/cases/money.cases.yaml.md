---
source: shared/cases/money.cases.yaml
source_sha256: 7b7eeb2464979a97506f002ac7ef13387e6c4831efc56634cd66b6578b714fc1
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T10:48:01.739119+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/cases/money.cases.yaml

## Purpose
A shared, language-neutral table of test cases for money handling, where amounts are whole minor units. It pins down how any implementation reading this file must interpret currency exponents, text and number conversion, formatting, fit checks, apportionment and rate scaling. Per its header comments, the ISO 4217 exponent table itself lives in `money.ts`. This file only records the expected behavior.

## Key elements
The file has a single top-level `cases:` list. Each entry is a flow-style map with a `name` and a `kind`. The kinds are:

- `exponent`: currency code → decimal places (`currency`, `exponent`). Unlisted codes get 2.
- `minor-text`: decimal text → minor units (`value`, `currency`, `minor`). It moves digits without using floats and rounds half away from zero on the first dropped digit. Only plain `-?digits[.digits]` takes this path. Exponent form (`1e3`), a leading dot (`.5`), and non-numeric or empty text are read as numbers, and the last two give 0.
- `minor-number`: number → minor units (`value`, `currency`, `minor`). It computes `round(value * 10^exponent)`, with half rounding toward +infinity. NaN, ±Infinity and negative zero give 0.
- `decimal`: minor units → decimal text (`minor`, `currency`, `decimal`), padded to the currency's places and keeping the sign.
- `fits`: whether decimal text has no more places than the currency allows (`amount`, `currency`, `fits`). `NaN` and `Infinity` never fit.
- `apportion`: splits `total` over `weights` into `shares`. Every share is floored, then the leftover goes to the largest weight (the first on a tie). All-zero weights, a zero total, or empty weights give zeros or an empty list.
- `scale-by-rate`: `round(amount * rate)` (`amount`, `rate`, `result`), half toward +infinity. A non-finite rate gives 0.

## Relationships
No graph neighbors. It is a standalone data file with no declared dependencies.

## Notes
- Exponent 2 is the default. The file covers the non-default currencies JPY, KRW and ISK (0), KWD, BHD and IQD (3), and CLF (4).
- HUF, IDR, COP, PKR, LBP and MGA are 2 here, but CLDR (`Intl`) says 0. IQD is 3 here, but CLDR says 0. The cases follow this file, not `Intl`.
- Currency codes are case-sensitive: lowercase `jpy` is unlisted and gets 2.
- Rounding differs by path. Text rounds half away from zero (`-19.995` → `-2000`), and numbers and rates round half toward +infinity (`-0.5` JPY → 0, `-505 * 0.5` → `-252`).
- `'1.005'` as text gives 101 minor units, which shows the case avoids the float trap.
- `'-0'` and `'-0.00'` give 0.
- The formatter keeps long inline maps on one line and breaks longer ones across lines. Edits should keep that style.
