---
source: src/modules/webhooks/rules.schema.ts
generated_at: 2026-12-14T14:55:12.137802+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/rules.schema.ts

## Purpose
Defines the Zod schema for `rules.yaml` (the retry ladder and auto-disable thresholds for webhooks) and declares what `npm run regenerate` writes from it. The module doc describes these as numbers and lists that the PHP twin copies, kept here as data.

## Key elements
- `count` (internal): a positive integer, `z.int().positive()`. Used for every numeric field.
- `rulesSchema`: strict Zod object (unknown keys rejected) describing `rules.yaml`:
  - `retry.delaysMs`: array of `count`, at least one entry. It is the wait in milliseconds after each failed attempt, and the last entry ends the ladder.
  - `autoDisable.maxConsecutiveFailures`: number of exhausted retry chains in a row before a subscription auto-disables.
  - `autoDisable.minFailingMs`: how long, in milliseconds, the failure streak must have run.
- `rulesGenerate` (`GenerateSpec`): the generation spec. It names a generated output file, `rules.generated.ts` under the webhooks `domain/` folder, with two `verbatim` exports:
  - `retryRules`, taken from the `retry` field.
  - `autoDisableRules`, taken from the `autoDisable` field.

## Relationships
- Imports only the type `GenerateSpec` from `src/infrastructure/config/shared-rules/generate-spec.ts`, which gives `rulesGenerate` its shape.

## Notes
- Both objects are `strictObject`, so any extra key in `rules.yaml` fails validation.
- Generated exports use the `verbatim` shape, so they mirror the YAML sections without transformation.
