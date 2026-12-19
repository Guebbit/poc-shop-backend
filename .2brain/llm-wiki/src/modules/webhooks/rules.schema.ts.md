---
source: src/modules/webhooks/rules.schema.ts
<<<<<<< HEAD
source_sha256: 3a2e9f6a12179c2f90dc92178b9ff9b276b62dc391a05a1d8f12a182537b6515
context_sha256: 6277b53e7bc3f1afb11644d8caa61e5b9910f601b0be8f9824a0038ad1c62f4c
generated_at: 2026-12-15T06:34:30.086325+00:00
=======
generated_at: 2026-12-19T06:25:52.142985+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/rules.schema.ts

## Purpose
<<<<<<< HEAD
Defines the Zod schema for `rules.yaml` (the webhooks module's retry ladder and auto-disable thresholds) and declares what `npm run regenerate` writes from it. The numbers are kept as data in one place because a PHP twin copies them (per the module doc).

## Key elements
- `count` (private): a positive integer, `z.int().positive()`. Every numeric value in the schema uses it.
- `rulesSchema`: a strict Zod object, so unknown keys are rejected. It has two sections:
  - `retry.delaysMs`: a non-empty array of counts. Each entry is the wait in milliseconds after a failed attempt, and the last entry ends the ladder.
  - `autoDisable.maxConsecutiveFailures`: the number of exhausted retry chains in a row before a subscription auto-disables.
  - `autoDisable.minFailingMs`: how long, in milliseconds, the failure streak must have run.
- `rulesGenerate`: a `GenerateSpec` that sets the generated output path (`out`) and two exports. Both use the `verbatim` shape:
=======
Defines the Zod schema for `rules.yaml` in the webhooks module, and declares what `npm run regenerate` writes from it. The file holds the webhook retry ladder and the auto-disable thresholds as data. The module doc says these are numbers and lists that the PHP twin copies.

## Key elements
- `count` (internal): a positive integer, `z.int().positive()`. All numeric fields use it.
- `rulesSchema`: a strict Zod object, so unknown keys are rejected at every level. It has two sections:
  - `retry.delaysMs`: a non-empty array of counts. Each entry is the wait in milliseconds after a failed attempt, and the last entry ends the ladder.
  - `autoDisable.maxConsecutiveFailures`: the number of exhausted retry chains in a row before a subscription auto-disables.
  - `autoDisable.minFailingMs`: how long, in milliseconds, the failing streak must have run.
- `rulesGenerate` (a `GenerateSpec`): sets the generated output path (the `out` field) to `src/modules/webhooks/domain/rules.generated.ts`. It declares two exports, both with `shape: 'verbatim'`:
>>>>>>> core
  - `retryRules`, copied from the `retry` field.
  - `autoDisableRules`, copied from the `autoDisable` field.

## Relationships
<<<<<<< HEAD
- It imports the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts`, which defines the shape of `rulesGenerate`. The import is type-only.

## Notes
- Both `z.strictObject` levels reject extra keys, so a new rule needs a schema change and a matching `exports` entry in `rulesGenerate`.
- The generated output is derived from `rules.yaml`, so it should not be edited by hand.
=======
- Imports the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts`. `rulesGenerate` is typed against it. The import is type-only.

## Notes
- Because `strictObject` is used, any new key in `rules.yaml` must be added to `rulesSchema` first, or validation fails.
- The file named in `rulesGenerate.out` is generated output, so change the values in `rules.yaml` and re-run `npm run regenerate` rather than editing it by hand.
>>>>>>> core
