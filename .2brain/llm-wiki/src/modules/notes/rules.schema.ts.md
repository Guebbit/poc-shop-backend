---
source: src/modules/notes/rules.schema.ts
generated_at: 2026-12-14T13:02:13.736567+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/rules.schema.ts

## Purpose
Defines the schema of the notes module's `rules.yaml` and the spec that tells the generator what to write from it. `rules.yaml` holds the module's audit action names and analytics event names as data, which the PHP twin also copies. The generated output is written by `npm run regenerate`.

## Key elements
- `rulesSchema`: a strict Zod object (unknown keys are rejected) with two keyed lists, built with `keyedListSchema`:
  - `audit`: keys must be dotted `noun.verb` strings. The pattern is lowercase letters, digits and underscores, with 2 to 4 dot-separated segments.
  - `analytics`: snake-case event names. The pattern is lowercase letters joined by at least one underscore, with no digits.
- `rulesGenerate` (a `GenerateSpec`): sets the output path to `src/modules/notes/rules.generated.ts`. It declares two `keyed-list` exports:
  - `notesAuditActions`, taken from the `audit` field.
  - `notesAnalyticsEvents`, taken from the `analytics` field.

## Relationships
- Imports `keyedListSchema` and the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts`. That file supplies the list-schema builder and the spec shape that this file's schema and generate spec conform to.

## Notes
- Audit names must be unique across modules. The regex only checks format, so uniqueness has to be enforced elsewhere, as the source comment notes.
- The output file named in `rulesGenerate.out` is generated, so change `rules.yaml` or this file and re-run `npm run regenerate` instead of editing it by hand.
