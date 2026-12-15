---
source: src/modules/notes/presenter.ts
source_sha256: 9afea1259fc26d4b5a73c2509435e4a7ac9c53caa9338d1e5558ef53c6fe9386
context_sha256: 8441a3d8c5822e88d797735c0bb230ae2552fdde23ce5a51f4a640927d082b14
generated_at: 2026-12-14T13:01:07.266503+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/presenter.ts

## Purpose
Converts stored note data into the wire shape that `openapi.yaml` declares, so every read and write returns the same `Note`. The one field a document can't supply is `actions`. The caller's service decides it and passes it in, and this file never computes it.

## Key elements
- `StoredNote`: type alias, `Omit<Note, 'actions'>`. It is a note as stored and read back, before the caller's `actions` are added.
- `presentNote(document, actions)`: takes a `NoteDocument` (Mongoose), calls `.toJSON()`, and casts the result to `Note`. It spreads in `actions` and wraps the result with `carryVersion`.
- `presentNoteRow(row, actions)`: same as `presentNote`, but for a search row that is already in wire shape (`StoredNote`). It spreads the row, adds `actions`, and applies `carryVersion`.
- `presentNoteExport(row, translations?)`: builds a row for the account data export. It carries no `actions`, because those are per caller. It adds `translations` (a map of tag to `{ title }`) only when one is supplied, never as `{}`.

## Relationships
- `src/types/index.ts` (`@types`): supplies `Note` and `NoteActions`, the contract types used in every signature.
- `src/modules/notes/model.ts`: supplies the `NoteDocument` type that `presentNote` takes. Its schema `toJSON` transform (`_id` to `id`, owner as hex) is what `presentNote` relies on.
- `src/infrastructure/persistence/versioning.ts`: supplies `carryVersion`, which `presentNote` and `presentNoteRow` use to wrap their output.
- `src/modules/notes/services/crud.ts`, `src/modules/notes/services/personal-data.ts`, `src/modules/notes/services/present.ts`, and `src/modules/notes/repository.ts` are neighbors in the graph. The file itself only shows that service callers provide `actions` and that repository rows (search results, reads) are the input to `presentNoteRow` and `presentNoteExport`. It doesn't show which neighbor calls which function.

## Notes
- `presentNote` has a single cast, `document.toJSON() as Note`, because Mongoose types `toJSON` as `any`. A comment in the file says `toJSON` leaves no date or id object and that the contract tests check the rest.
- `presentNoteExport` returns `StoredNote` plus optional `translations`, not a full `Note`.
