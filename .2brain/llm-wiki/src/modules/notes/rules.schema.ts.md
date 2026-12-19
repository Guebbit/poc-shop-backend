---
source: src/modules/notes/rules.schema.ts
generated_at: 2026-12-19T11:36:57.535001+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/rules.schema.ts

## Purpose
Defines the schema of the notes module's `rules.yaml` and the spec for what `npm run regenerate` writes from it. `rules.yaml` holds the module's audit and analytics names as data, which the PHP twin copies. This file declares the two lists ("the note's two lists") and how they become generated TypeScript.

## Key elements
- `rulesSchema`: a strict Zod object (unknown keys are rejected) with two fields, both built with `keyedListSchema(...)`:
  - `audit`: keys must be dotted `noun.verb` strings. The regex `/^[a-z][\d_a-z]*(\.[a-z][\d_a-z]*){1,3}$/` allows 2 to 4 dot-separated segments of lowercase letters, digits and underscores. Names must be unique across modules, which `tests/cross-cutting/audit-actions.test.ts` checks.
  - `analytics`: snake-case event names. The regex `/^[a-z]+(_[a-z]+)+$/` needs at least two lowercase-letter words joined by underscores. Naming rules are in `docs/understand/analytics.md#naming`.
- `rulesGenerate`: a `GenerateSpec` that sets the output path to `src/modules/notes/rules.generated.ts` and declares two `keyed-list` exports:
  - `notesAuditActions` from the `audit` field, described as the audit action vocabulary the module owns.
  - `notesAnalyticsEvents` from the `analytics` field, described as the event names the module fires, keyed by intent.

## Relationships
- Imports `keyedListSchema` and the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts`. That file supplies the list-schema builder and the spec type that `rulesGenerate` conforms to.

## Notes
- The `field` values in `rulesGenerate` (`audit`, `analytics`) must match the keys of `rulesSchema`.
- The header comment says "In any module" for the general role and "Here" for the notes-specific part. This suggests other modules have parallel `rules.schema.ts` files, but only this file's content is visible here.
