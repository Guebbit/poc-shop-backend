---
source: src/modules/notes/audit.ts
source_sha256: f33b83f4f6569f0e3f4c0943525840f081cf3f35098270c2f8818d20fb9ee06f
context_sha256: 7ba2b99c139553290754adc6b648f9d36e0428757b9c2a250fa02e792def5acb
generated_at: 2026-12-14T12:57:34.245771+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/audit.ts

## Purpose
Declares the audit actions the `notes` module emits. It exposes the action vocabulary generated from `rules.yaml` and registers it into the app-wide `AuditActionMap` type, so the global audit action union grows only when this module is enabled. The audited operations are create, update, status change, delete and cover change of a note.

## Key elements
- `notesAuditActions` — re-exported from `./rules.generated`. This is the action vocabulary, generated from `rules.yaml`.
- `AuditActionMap` augmentation — a `declare module '@infrastructure/observability/audit'` block that adds a `notes` key. Its type is the union of the values of `notesAuditActions`.

## Relationships
- `src/modules/notes/services/cover.ts`, `src/modules/notes/services/crud.ts` and `src/modules/notes/services/transition.ts` are graph neighbors whose names match the audited operations (cover change, create/update/delete, status change). The file content doesn't show how they use these actions.
- `src/modules/notes/tests/integration/capabilities.test.ts` and `src/modules/notes/tests/integration/service.test.ts` are also graph neighbors. The file content doesn't show how they relate to it.

## Notes
- The file has no runtime logic of its own. It only re-exports and augments types.
- Don't edit the action list here. It comes from `rules.yaml` through the generated file `./rules.generated`.
- The augmented `AuditActionMap` is defined in `src/infrastructure/observability/audit.ts`.
- Further documentation: `docs/operate/winston.md#audit-events`.
