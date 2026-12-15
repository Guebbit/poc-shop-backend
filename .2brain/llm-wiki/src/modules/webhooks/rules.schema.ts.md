---
source: src/modules/webhooks/rules.schema.ts
source_sha256: 3a2e9f6a12179c2f90dc92178b9ff9b276b62dc391a05a1d8f12a182537b6515
context_sha256: 6277b53e7bc3f1afb11644d8caa61e5b9910f601b0be8f9824a0038ad1c62f4c
generated_at: 2026-12-15T06:34:30.086325+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/rules.schema.ts

## Purpose
Defines the Zod schema for `rules.yaml` (the webhooks module's retry ladder and auto-disable thresholds) and declares what `npm run regenerate` writes from it. The numbers are kept as data in one place because a PHP twin copies them (per the module doc).

## Key elements
- `count` (private): a positive integer, `z.int().positive()`. Every numeric value in the schema uses it.
- `rulesSchema`: a strict Zod object, so unknown keys are rejected. It has two sections:
  - `retry.delaysMs`: a non-empty array of counts. Each entry is the wait in milliseconds after a failed attempt, and the last entry ends the ladder.
  - `autoDisable.maxConsecutiveFailures`: the number of exhausted retry chains in a row before a subscription auto-disables.
  - `autoDisable.minFailingMs`: how long, in milliseconds, the failure streak must have run.
- `rulesGenerate`: a `GenerateSpec` that sets the generated output path (`out`) and two exports. Both use the `verbatim` shape:
  - `retryRules`, copied from the `retry` field.
  - `autoDisableRules`, copied from the `autoDisable` field.

## Relationships
- It imports the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts`, which defines the shape of `rulesGenerate`. The import is type-only.

## Notes
- Both `z.strictObject` levels reject extra keys, so a new rule needs a schema change and a matching `exports` entry in `rulesGenerate`.
- The generated output is derived from `rules.yaml`, so it should not be edited by hand.
