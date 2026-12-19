---
source: src/infrastructure/config/shared-rules/vat.ts
source_sha256: 842e70aabb61705273330ec53a120e9740dfcb420431dfe3948088025d4d2f49
context_sha256: a3ba80d673b477ca8f995ead4709622a5976155e9965d6e9d44714e8475af2f1
generated_at: 2026-12-19T10:59:31.530978+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/config/shared-rules/vat.ts

## Purpose
Defines the Zod schema for `shared/rules/vat.yaml`. It describes the tax classes a product may carry and the VAT categories a country may allow, so the YAML can be validated when loaded.

## Key elements
- `vatSchema` (exported): a strict object (unknown keys are rejected) with a single `vat` key. Inside `vat`:
  - `ratedClasses`: a non-empty array of class names. These are the classes whose rate is a dated entry.
  - `zeroClass`: a single class name. This class is always 0 and takes no entry.
  - `categories`: a non-empty array of single uppercase letters (`/^[A-Z]$/`), holding EN 16931 VAT category codes.
- `classNameSchema` (module-private): a string matching `/^[a-z]+(_[a-z]+)*$/`. That means lower-case words joined by underscores, the form used for names written into a contract enum.
- A `.refine` on the `vat` object fails with the message `a class or a category is listed twice` when either of these holds:
  - `ratedClasses` plus `zeroClass` contain a duplicate. This also catches `zeroClass` appearing in `ratedClasses`.
  - `categories` contains a duplicate.

## Relationships
- `src/infrastructure/config/shared-rules/registry.ts` is a graph neighbor of this file. The file itself does not show how the registry uses the schema.
- `src/modules/tax-rules/tests/unit/vat-rules.test.ts` is a graph neighbor and a unit-test file for the VAT rules. The file itself does not show what it covers.

## Notes
- Use relative imports only in this file. The module doc points to `src/infrastructure/config/shared-rules/load.ts` as the reason. The only import is `zod`.
- The `eslint-disable` for `@typescript-eslint/no-deprecated` is there because zod 4 still accepts `message` in `refine`. The comment says moving every refine to `error` would be its own sweep.
- Class names allow only lower-case letters and underscores. Digits and upper case are rejected.
