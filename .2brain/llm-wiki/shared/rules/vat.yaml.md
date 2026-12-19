---
source: shared/rules/vat.yaml
generated_at: 2026-12-19T10:51:32.201945+00:00
model: claude-code:claude-sonnet-5-5
---

# shared/rules/vat.yaml

## Purpose
Defines the VAT vocabulary of a product: which tax classes exist and which EN 16931 categories a country may allow. It deliberately holds no rates. Rates are dated entries that a staff member adds through the `tax-rules` module, because a rate belongs to a deployment's country and changes by law.

## Key elements
All keys sit under a top-level `vat` mapping:
- `ratedClasses`: `[standard, reduced, second_reduced, super_reduced]`. These are the Directive's class names, and each one has a dated rate entry.
- `zeroClass`: `zero`. This class is always 0 and has no rate entry.
- `categories`: `[S, Z, E]`. These are the EN 16931 categories: S (standard), Z (zero-rated) and E (exempt).

A product's `taxClass` is one of `ratedClasses` or the `zeroClass`.

## Relationships
- `shared/rules/defaults.yaml` is a graph neighbor. Nothing in `vat.yaml` references it directly, so the link is only structural: both are files in `shared/rules/`.

## Notes
- This file is not read at boot. `npm run regenerate` writes `src/modules/tax-rules/vat.generated.ts` from it, so run that command after editing.
- Do not add rates here. They are dated entries managed through `tax-rules`.
