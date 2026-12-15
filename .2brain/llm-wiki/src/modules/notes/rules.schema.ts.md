---
source: src/modules/notes/rules.schema.ts
generated_at: 2026-12-15T06:17:51.729134+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/rules.schema.ts

## Purpose
Defines the schema of the notes module's `rules.yaml` and the spec for what `npm run regenerate` writes from it. `rules.yaml` holds the audit and analytics names as data, which the PHP twin copies. This file declares the notes module's two lists: audit actions and analytics events.

## Key elements
- **`rulesSchema`**: a strict Zod object (`z.strictObject`, so unknown keys are rejected) with two fields, both built with `keyedListSchema(...)`:
  - `audit`: dotted `noun.verb` strings, matching `/^[a-z][\d_a-z]*(\.[a-z][\d_a-z]*){1,3}$/`. They must be unique across modules.
  - `analytics`: snake-case event names with at least two segments, matching `/^[a-z]+(_[a-z]+)+$/`.
- **`rulesGenerate`**: a `GenerateSpec` whose output path is `src/modules/notes/rules.generated.ts`. It has two `keyed-list` exports:
  - `notesAuditActions`, from the `audit` field.
  - `notesAnalyticsEvents`, from the `analytics` field.

## Relationships
- Imports `keyedListSchema` and the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts`. That file supplies the list-schema builder and the generation-spec contract used here.

## Notes
- The module doc says this file's role is the same in any module. Only the two lists (audit, analytics) are specific to notes.
- Each export's `field` must match a key of `rulesSchema`.
