---
source: src/modules/users/rules.schema.ts
generated_at: 2026-12-14T14:37:57.263862+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/rules.schema.ts

## Purpose
Defines the schema of the `rules.yaml` file for the users module and the spec for what `npm run regenerate` writes from it. Here, the rules data is the argon2id cost used for every new password hash. It keeps those numbers as data, so the PHP twin copies can use the same values.

## Key elements
- `rulesSchema`: a strict Zod object (`z.strictObject`) describing `rules.yaml`. It has one key, `passwordHash`, which holds three positive integers:
  - `memoryKib`: memory cost in KiB (`m`).
  - `passes`: passes over that memory (`t`).
  - `parallelism`: lanes (`p`).
- `rulesGenerate`: a `GenerateSpec` that sets the generated output path (`out`) to `src/modules/users/rules.generated.ts`. It declares one export, `passwordHashCost`, with shape `verbatim`, taken from the `passwordHash` field. Its description is "The argon2id cost every new password hash is made with."
- `positive` (not exported): a helper for a positive whole number, `z.int().positive()`.

## Relationships
- Imports the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts` (type-only import). `rulesGenerate` is typed with it, so the generator's contract is enforced on this module's spec.

## Notes
- `z.strictObject` rejects unknown keys at every level, so a stray or misspelled key in `rules.yaml` fails validation.
- The generated output file named in `rulesGenerate.out` is produced by `npm run regenerate`, so change `rules.yaml` and the schema rather than editing it by hand.
