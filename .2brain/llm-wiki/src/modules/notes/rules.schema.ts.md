---
source: src/modules/notes/rules.schema.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:17:51.729134+00:00
=======
source_sha256: 0fc418e98ce9ee486e40d1c575085b920c179216d4f5db6fda59703f866b7275
context_sha256: 6277b53e7bc3f1afb11644d8caa61e5b9910f601b0be8f9824a0038ad1c62f4c
generated_at: 2026-12-19T06:22:33.069466+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/rules.schema.ts

## Purpose
<<<<<<< HEAD
Defines the schema of the notes module's `rules.yaml` and the spec for what `npm run regenerate` writes from it. `rules.yaml` holds the audit and analytics names as data, which the PHP twin copies. This file declares the notes module's two lists: audit actions and analytics events.

## Key elements
- **`rulesSchema`**: a strict Zod object (`z.strictObject`, so unknown keys are rejected) with two fields, both built with `keyedListSchema(...)`:
  - `audit`: dotted `noun.verb` strings, matching `/^[a-z][\d_a-z]*(\.[a-z][\d_a-z]*){1,3}$/`. They must be unique across modules.
  - `analytics`: snake-case event names with at least two segments, matching `/^[a-z]+(_[a-z]+)+$/`.
- **`rulesGenerate`**: a `GenerateSpec` whose output path is `src/modules/notes/rules.generated.ts`. It has two `keyed-list` exports:
=======
Defines the schema of the notes module's `rules.yaml` and the spec for what `npm run regenerate` writes from it. `rules.yaml` holds the module's audit action names and analytics event names as data, which the PHP twin copies. The file declares the notes module's two lists.

## Key elements
- `rulesSchema`: a strict Zod object (`z.strictObject`, so unknown keys are rejected) with two fields, both built with `keyedListSchema(...)`:
  - `audit`: dotted `noun.verb` strings. The regex allows 2–4 lowercase segments of letters, digits and underscores, each starting with a letter. Names must be unique across modules, which `tests/cross-cutting/audit-actions.test.ts` checks.
  - `analytics`: snake-case event names with at least two underscore-separated lowercase words. The naming rules are in `docs/understand/analytics.md#naming`.
- `rulesGenerate`: a `GenerateSpec` whose `out` path is the generated rules file for the notes module. It has two `keyed-list` exports:
>>>>>>> core
  - `notesAuditActions`, from the `audit` field.
  - `notesAnalyticsEvents`, from the `analytics` field.

## Relationships
<<<<<<< HEAD
- Imports `keyedListSchema` and the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts`. That file supplies the list-schema builder and the generation-spec contract used here.

## Notes
- The module doc says this file's role is the same in any module. Only the two lists (audit, analytics) are specific to notes.
- Each export's `field` must match a key of `rulesSchema`.
=======
- Imports `keyedListSchema` and the `GenerateSpec` type from `src/infrastructure/config/shared-rules/generate-spec.ts`. The first builds the per-field validators. The second types `rulesGenerate`.

## Notes
- The `audit` and `analytics` field names in `rulesSchema` must match the `field` values in `rulesGenerate.exports`.
- Per the file header, this layout is the same in any module. Only the two lists are specific to notes.
>>>>>>> core
