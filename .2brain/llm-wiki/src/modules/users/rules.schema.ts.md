---
source: src/modules/users/rules.schema.ts
source_sha256: 3fd541a6358c88b676a9654e4eccba99ef56446974ab5f4f370c62e6dc83640d
context_sha256: 6277b53e7bc3f1afb11644d8caa61e5b9910f601b0be8f9824a0038ad1c62f4c
generated_at: 2026-12-15T06:32:40.198890+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/rules.schema.ts

## Purpose
Defines the schema of the users module's `rules.yaml` and the spec for what `npm run regenerate` writes from it. Per its header, the module holds numbers and lists that the PHP twin also copies, expressed as data. Here, that data is the argon2id cost used for every new password hash.

## Key elements
- `rulesSchema`: a strict Zod object (unknown keys rejected) describing `rules.yaml`. It has one `passwordHash` object with three required positive-integer fields:
  - `memoryKib`: memory cost in KiB (argon2 `m`).
  - `passes`: passes over that memory (`t`).
  - `parallelism`: lanes (`p`).
- `rulesGenerate`: a `GenerateSpec` that names the generated output file (its `out` path). It declares one export, `passwordHashCost`. That export uses the `verbatim` shape, takes the `passwordHash` field as is, and has the description "The argon2id cost every new password hash is made with."
- `positive` (not exported): a Zod `int().positive()` helper shared by the three fields.

## Relationships
- Imports the `GenerateSpec` type (type-only) from `src/infrastructure/config/shared-rules/generate-spec.ts`. `rulesGenerate` is typed with it, so the generator's contract constrains the shape of this spec.

## Notes
- The generated output is produced by `npm run regenerate`. Change `rules.yaml` and re-run that command rather than editing the output by hand.
- Adding a new rule needs both a schema entry in `rulesSchema` and a matching export entry in `rulesGenerate`.
