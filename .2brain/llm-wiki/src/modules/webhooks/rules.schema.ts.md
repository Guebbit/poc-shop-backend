---
source: src/modules/webhooks/rules.schema.ts
generated_at: 2026-12-19T12:25:47.612484+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/webhooks/rules.schema.ts

## Purpose
Defines the Zod schema for `rules.yaml` in the webhooks module, and declares what `npm run regenerate` writes from it. The file holds the webhook retry ladder and the auto-disable thresholds as data. Per the module doc, the PHP twin copies these numbers and lists too, so they are kept as shared data.

## Key elements
- `count` (private): a positive whole number, `z.int().positive()`. It is the building block for every numeric field.
- `rulesSchema`: a `z.strictObject`, so unknown keys are rejected. It has two sections:
  - `retry.delaysMs`: an array of `count` with at least one entry. Each entry is the wait in milliseconds after a failed attempt, and the last entry ends the ladder.
  - `autoDisable.maxConsecutiveFailures`: the number of exhausted chains in a row before a subscription auto-disables.
  - `autoDisable.minFailingMs`: how long, in milliseconds, the failure streak must have run.
- `rulesGenerate`: a `GenerateSpec` that names a generated output file, `rules.generated.ts` in the module's `domain/` folder. It declares two exports, both with shape `verbatim`:
  - `retryRules`, taken from the `retry` field.
  - `autoDisableRules`, taken from the `autoDisable` field.

## Relationships
- Imports the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts` (type-only import). `rulesGenerate` is typed against it.

## Notes
- Both objects are strict, so a new key in `rules.yaml` fails validation until it is added here.
- All `verbatim` exports copy the named top-level section as is. Changing a field name in the schema changes the shape of the generated export.
- Further background is in `docs/understand/shared-rules.md`, in the section on layout.
