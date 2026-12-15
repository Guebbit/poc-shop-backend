---
source: src/modules/notes/tests/factories.ts
source_sha256: 8a98b5bcf0cd71189bae253b6c98194895d62c534c9bf763d15eac3228432ab5
context_sha256: 7c899074d050fcd61bd07bbad2a7b788e9ca4b74f21535f0710a53c237567fdb
generated_at: 2026-12-14T13:04:47.633071+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/factories.ts

## Purpose
Test helpers that persist and read back notes through the real note repository (the test database). The pure builder, `makeNote`, lives in `src/modules/notes/factories.ts`, which the demo seed is built from. This file only adds the database-touching layer on top of it.

## Key elements
- `createNote(overrides)`: builds a note with `makeNote(overrides)` and saves it with `noteRepository.create`. `overrides` must include the owner (`userId`). Returns `Promise<NoteDocument>`.
- `fieldOf(id, field)`: reads one stored field of a note via `noteRepository.findById`. It returns `undefined` if the note or the field is absent. It is typed so the result matches the field's type on `NoteDocument`.
- `readNote(id)`: returns the stored `NoteDocument`, or `null` if none exists. It is meant for editing a note's text and then calling `saveNote`.
- `saveNote(document)`: persists a document that a test has already loaded and changed in memory, via `noteRepository.save`.

## Relationships
- Imports `makeNote` and `NoteOverrides` from `src/modules/notes/factories.ts` (the builder).
- Imports `noteRepository` from `src/modules/notes/repository.ts` for all persistence.
- Imports the `NoteDocument` type from `src/modules/notes/model.ts`.
- The notes tests use these helpers, including the contract (`api.contract.test.ts`) and integration tests (`capabilities`, `service`, `sitemap`, `translations`). The same goes for `spec-world.ts`, the cross-module locales and account contract and integration tests, and the top-level integration tests (`draft-language-*`, `erasure`).

## Notes
- Keep persistence here and note-building in `src/modules/notes/factories.ts`. The builder file feeds the demo seed, so it should stay free of database access.
- `fieldOf` hides the `await` in the middle of a `findById(...)` lookup, so assertions after a write stay short.
