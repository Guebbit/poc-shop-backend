---
source: shared/rules/schemas/vat.generated.schema.json
source_sha256: eef2f08be98f6c4d3cdf0c56e71fa545fcd54772745c3554ec5eb4d8fa7c458d
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-19T10:51:25.257020+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/schemas/vat.generated.schema.json

## Purpose
A JSON Schema (draft 2020-12) that validates the shape of a VAT configuration object. The `.generated` name suggests it is produced by tooling rather than written by hand, so changes should go through the generator, not this file. The file itself doesn't say what generates it.

## Key elements
- **Root object**: requires a single `vat` property. No other top-level keys are allowed (`additionalProperties: false`).
- **`vat.ratedClasses`**: required array with at least 1 item. Each item is a string in lowercase snake_case (`^[a-z]+(_[a-z]+)*$`).
- **`vat.zeroClass`**: required string, also lowercase snake_case (same pattern).
- **`vat.categories`**: required array with at least 1 item. Each item is a single uppercase letter (`^[A-Z]$`).
- **`vat` object**: all three fields are required and no extra properties are allowed.

## Relationships
No graph neighbors. Nothing in the dependency graph imports or references this file.

## Notes
- The schema checks format only. It doesn't enforce that `zeroClass` is absent from `ratedClasses`, that items are unique (there is no `uniqueItems`), or that the values refer to anything defined elsewhere.
- The snake_case pattern rejects digits, uppercase letters, leading or trailing underscores, and consecutive underscores.
- `categories` entries are limited to one character, A–Z, so there are at most 26 distinct categories.
