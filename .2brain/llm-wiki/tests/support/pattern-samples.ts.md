---
source: tests/support/pattern-samples.ts
source_sha256: 94b40215d6927c50a410e26ef40ac630bdadf3b5ddd49fc19be8165d8ce73f6b
context_sha256: 11890061a6fa597e78de28bb589158ab33a7fb06f3fcd61df74c62b489bd7454
generated_at: 2026-12-14T16:03:06.047455+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/pattern-samples.ts

## Purpose
Holds a single table of known-good strings for regex `pattern`s that the OpenAPI contract declares but that a generator cannot build a value for on its own. Registering a tricky pattern once here, rather than once per generator, means a generator that finds no entry can fail loudly instead of emitting a value the contract forbids.

## Key elements
- `PATTERN_SAMPLES` (module-private): `Record<string, string>` keyed on the regex source exactly as `openapi.yaml` writes it (the same string `RegExp.source` yields on the generated zod schema). Entries cover:
  - locale tags (`'it'`)
  - country code (`'IT'`)
  - currency code (`'EUR'`, the shop's own currency, so refund and checkout currency-match rules also pass)
  - the shared Id (an ObjectId-shaped `'65dc8a99604c307b702b5ccc'`)
  - identifier-shaped strings
  - `paymentMethodRef` (`'pm_card_visa'`, which must contain a letter so a bare card number is refused)
  - decimal amounts (`'1.00'`)
  - buyer VAT number (`'IT01234567890'`)
  - an https-only URL
- `usesLookaround(source)`: returns true when the regex source contains `(?=`, `(?!`, `(?<=` or `(?<!`. `fast-check`'s `stringMatching` cannot build strings for lookaround patterns.
- `sampleForPattern(source)`: returns the registered sample, or `undefined` if there is no entry.

## Relationships
The header comment says the table serves every generator that walks the contract. It is read by both the contract-side generator and the zod-schema-side generator, which find the same entry from their own half of the contract. The neighbors `contract-data.ts`, `spec-arbitraries.ts` and `spec-walk.ts` are the likely consumers, but this file imports nothing and the source shown does not say which of them calls which export.

## Notes
- Keys must match the regex source character for character, including escaping. For example, `'^[\\d_-]*[A-Za-z][\\w-]*$'` is written with doubled backslashes in TS, and the `\w` form is how the zod schema spells `[A-Za-z0-9_]`.
- Some patterns appear in more than one spelling (e.g. two locale forms, `^[a-z]{2}$`), so a new spelling of an existing pattern needs its own entry.
- `usesLookaround` inspects the regex source rather than catching the library's "Lookahead not implemented" error, because that message could change in a library upgrade.
- Samples are chosen to satisfy backend rules as well as the contract, not just to match the regex (the Id and currency entries are examples).
