---
source: src/modules/notes/rules.yaml
source_sha256: 3f640349b89840a7cd81ae013c36a370eb6962404902fd2e2a90c0a4be43cc1b
context_sha256: 1db6f1e92515af6467e76d17917651897685b578d8c480dda6db78731674b2a0
generated_at: 2026-12-14T13:02:23.233564+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/rules.yaml

## Purpose
Declares the note module's audit action names and analytics event names as YAML data. It is not read at runtime. `npm run regenerate` generates a TypeScript file from it, so the strings can type the app-wide `AuditActionMap` and `AnalyticsEventMap` unions. A list loaded at runtime would widen to `string`.

## Key elements
- `audit` is a list of entries, each with a `value` and a `description`:
  - `note.created`: a note was created.
  - `note.updated`: a note's fields were edited.
  - `note.status_changed`: a note moved between statuses.
  - `note.deleted`: a note was deleted.
  - `note.cover_changed`: a note's cover image was set or removed.
- `analytics` is a list in the same shape. It currently has one entry:
  - `note_published`: a note was published.

## Relationships
The dependency graph lists no neighbors. The header comment names these links:
- `npm run regenerate` reads this file and writes a generated TypeScript file from it.
- The generated output types the app-wide `AuditActionMap` and `AnalyticsEventMap` unions.

## Notes
- Don't edit the generated output by hand. Change this YAML and rerun `npm run regenerate`.
- Each generated constant's key is derived from its `value`: uppercase, with `.` changed to `_`. For example, `note.status_changed` gives `NOTE_STATUS_CHANGED`.
- Audit values use dotted names (`note.created`). The analytics value uses snake case (`note_published`).
