---
source: src/modules/notes/rules.yaml
source_sha256: 3f640349b89840a7cd81ae013c36a370eb6962404902fd2e2a90c0a4be43cc1b
context_sha256: bde8995ce7560ee5e8ac1358960b4b35c7e65287dd6d734646bb983d50dba316
generated_at: 2026-12-19T11:37:05.890384+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/rules.yaml

## Purpose
Declares the note module's audit-action and analytics-event names, each with a description. It is the source of truth for these strings. They are not read at runtime. `npm run regenerate` generates a TypeScript file from this YAML, and those strings type the app-wide `AuditActionMap` and `AnalyticsEventMap` unions. A list loaded at runtime would widen to `string`, so the names are generated at build time instead.

## Key elements
- `audit` list, with five entries:
  - `note.created`: a note was created.
  - `note.updated`: a note's fields were edited.
  - `note.status_changed`: a note moved between statuses.
  - `note.deleted`: a note was deleted.
  - `note.cover_changed`: a note's cover image was set or removed.
- `analytics` list, with one entry:
  - `note_published`: a note was published.
- Each entry has a `value` (the name string) and a `description`.

## Relationships
- `src/modules/notes/openapi.yaml` is a neighboring spec in the same module. Nothing in this file references it, so the dependency is only structural.
- Per the header comment, the generated TypeScript file is produced from this file by `npm run regenerate`, and the app-wide `AuditActionMap` and `AnalyticsEventMap` types consume it.

## Notes
- Don't edit the generated output by hand. Edit this YAML and rerun `npm run regenerate`.
- The generated constant's key is derived from `value`: uppercase, with `.` replaced by `_`. For example, `note.status_changed` gives `NOTE_STATUS_CHANGED`, and `note_published` gives `NOTE_PUBLISHED`.
- Audit values use dotted names (`note.created`). Analytics values use snake_case without a dot (`note_published`).
