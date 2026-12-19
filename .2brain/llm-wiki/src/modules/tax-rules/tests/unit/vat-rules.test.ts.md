---
source: src/modules/tax-rules/tests/unit/vat-rules.test.ts
source_sha256: a1297b9137b768efbabb5441d5f853200a610afba3d008136da264221d906b85
context_sha256: 9f43a472ea302b487f2273e0302cfb7293317fdf6ac03ccaacab4e37c16844b4
generated_at: 2026-12-19T12:21:40.788478+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tax-rules/tests/unit/vat-rules.test.ts

## Purpose
Unit tests that keep `shared/rules/vat.yaml` consistent with the places the API contract repeats its tax classes and VAT categories. The contract can't read the YAML, so the test asserts each contract enum equals the YAML-derived values. It also checks that the YAML schema rejects duplicates and unknown keys.

## Key elements
- `enumOf(fragment, schema)`: reads `src/modules/<fragment>/openapi.yaml`, parses it with `yaml`, and returns the `enum` of `components.schemas[schema]`.
- `describe('shared/rules/vat.yaml')`:
  - Loads the YAML via `loadSharedRules('vat', vatSchema).vat`. It expects the generated `vatRules` (`ratedClasses`, `zeroClass`, `categories`) to equal the loaded values.
  - Expects the `products` contract's `TaxClass` enum to equal `[...ratedClasses, zeroClass]`.
  - Expects the `tax-rules` contract's `RatedTaxClass` to equal `ratedClasses` and its `VatCategory` to equal `categories`.
- `describe('the vat schema')`:
  - Uses a `valid` fixture: `{ vat: { ratedClasses: ['standard','reduced'], zeroClass: 'zero', categories: ['S','Z'] } }`.
  - Checks that `vatSchema.safeParse` accepts the fixture.
  - Uses `it.each` to check that it refuses five broken variants:
    - a rated class listed twice
    - the zero class also listed as rated
    - a category listed twice
    - a class name that isn't a contract word (`'Standard'`)
    - an unknown extra key

## Relationships
- `src/infrastructure/config/shared-rules/load.ts`: supplies `loadSharedRules`, which reads and validates the YAML against a schema.
- `src/infrastructure/config/shared-rules/vat.ts`: supplies `vatSchema`, the schema under test and the one passed to the loader.

## Notes
- Contract paths are resolved from `__dirname` (`../../..` points to `src/modules`), so moving the test breaks the lookups.
- `TaxClass` order matters: `toEqual` on arrays requires rated classes first, then the zero class.
- The schema cases only check `success === false`, not the specific error.
