---
source: src/modules/notes/factories.ts
source_sha256: ad06a4383a23f2f45f4f3ddbca3ec6d3b08d461c4d23018bf248083f4cc6b7e0
context_sha256: 5d30c96c0b070917e6068af61242209a075d07e7cb3141d0009dc3095048385e
generated_at: 2026-12-14T12:59:43.174907+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/factories.ts

## Purpose
Test and seed fixture builder for the notes module. It produces a single draft note with every field defaulted, so callers only specify what matters to their case. It is reachable at `@modules/notes/factories` and deliberately not exported from the module barrel, because it writes past the rules a service enforces.

## Key elements
- `NoteOverrides` (interface): the inputs a caller may vary.
  - `userId` is required and must be a 24-char hex string.
  - `title`, `body`, `status`, `id` and `publishedAt` are optional.
- `PinnedNote` (type): `Partial<NoteDocument>` with a required `_id: Types.ObjectId`. It describes a fixture whose `_id` is pinned, so a seed can find the same row again.
- `makeNote(overrides)`: returns a `Partial<NoteDocument>` ready for `noteRepository.create`.
  - Defaults are title `'A note'`, body `'What this note says.'` and status `NoteStatus.draft`.
  - `userId` is converted to a `Types.ObjectId`.
  - `_id` is set only when `id` is given.
  - `publishedAt` is set only when provided.

## Relationships
- Imports the `NoteDocument` type from `./model`, which gives the shape of the returned fixture.
- Imports the `NoteStatus` enum from `@types` (`src/types/index.ts`) for the default `draft` status and the `status` override type.
- `scenarios/notes.ts` and `src/modules/notes/tests/factories.ts` are graph neighbors. They are presumably the seed and test consumers the header describes, but their contents aren't visible here.

## Notes
- The result is a plain object, not a saved document. Persisting it is left to the caller, for example `noteRepository.create`.
- `makeNote` never sets `publishedAt` by default, and it does not tie `status` to `publishedAt`. Passing a published status without `publishedAt` (or the reverse) is not checked.
- `new Types.ObjectId(...)` throws if `userId` or `id` is not a valid 24-char hex string.
- `makeNote` returns `Partial<NoteDocument>`, not `PinnedNote`, even when `id` is passed. The `_id` is therefore not guaranteed by the return type.
