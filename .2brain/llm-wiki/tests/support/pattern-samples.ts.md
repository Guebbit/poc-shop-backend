---
source: tests/support/pattern-samples.ts
source_sha256: ec953c2597c6b8a22cde63a9d78127dd0d45b7ab41f27d9460f69c5085820552
context_sha256: 11890061a6fa597e78de28bb589158ab33a7fb06f3fcd61df74c62b489bd7454
generated_at: 2026-12-19T12:40:34.578542+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/pattern-samples.ts

## Purpose
A single table of known-good strings for `pattern` regexes that the contract (`openapi.yaml`) declares but that a test generator cannot build a value for on its own. Every generator that walks the contract shares the table, so a tricky pattern is registered once. A generator that finds no entry fails loudly instead of emitting a value the contract forbids.

## Key elements
- `PATTERN_SAMPLES` (private): a `Record<string, string>` keyed on the regex source exactly as `openapi.yaml` writes it. Entries cover:
  - locale and country/currency codes (currency sample is `EUR`, the shop's own currency, so payloads also pass refund and checkout currency-comparison rules)
  - the shared Id (an ObjectId-shaped sample)
  - identifier-shaped strings
  - exemption-reason keys
  - `paymentMethodRef` (must contain a letter, so a card number is refused)
  - decimal amounts (one sample, `1.00`, serves both signed and non-negative forms)
  - buyer VAT numbers
  - an https-only URL
- `usesLookaround(source)`: returns true if the source contains `(?=`, `(?!`, `(?<=` or `(?<!`. `fast-check`'s `stringMatching` cannot build strings for lookaround patterns.
- `sampleForPattern(source)`: returns the registered sample for a pattern, or `undefined` if there is no entry.

## Relationships
The listed neighbors (`contract-data.ts`, `spec-arbitraries.ts`, `spec-walk.ts`) are the generators that walk the contract. The file's header says a single table serves "every generator that walks the contract", and that both generators find the same entry "from their own half of the contract". Its imports and exports show no direct link to any of them, so the exact call sites are not visible here.

## Notes
- Keys must match the regex source exactly. The same string is what `RegExp.source` yields on the generated zod schema, so the contract side and the zod side look up the same entry.
- `usesLookaround` inspects the pattern source on purpose. The alternative is catching `fast-check`'s "Assertions of kind Lookahead not implemented yet!" error, whose message could change in a library upgrade.
- Some samples are chosen to satisfy backend rules as well as the contract, for example the ObjectId-shaped Id and `EUR`.
- The header's `@see` tags point to documentation sections named "endpoint-specific-glue" and "spec-valid-but-hostile"; those referenced files do not exist at the cited paths in this repository.
