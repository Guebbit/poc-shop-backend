---
source: scenarios/notes.ts
source_sha256: 6ece39802d5f5772ece9985d7d4d8f0b3f234034ce5ee5950802370e77e0d859
context_sha256: 2f066a9b9c8db4039456fed08a7d29f821c6fedad7152d348d4588bbbd76416f
generated_at: 2026-12-14T10:05:49.608564+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/notes.ts

## Purpose
Defines the `notes` module's slice of the demo dataset: a handful of notes in each status, so the module's screens open on real content. It is module-owned. Deleting the module deletes this file, which also removes its fixture entry.

## Key elements
- `SEED_NOTE_IDS` (private): pinned ObjectId strings (`...e01` to `...e04`), so journeys or screenshots can reference a specific row.
- `noteFixtures` (private): four `PinnedNote` records built with `makeNote(...)` and given fixed `_id`s:
  - The editor (`SEED_EDITOR_ID`) has one published, one draft (the default status, since none is passed) and one archived note.
  - The admin (`SEED_ADMIN_ID`) has one published "Welcome to the notes module" note, which is meant to be copied. This gives the public door something to read.
- `seedNoteCollection` (private): runs `insertIfAbsent(noteRepository, fixture)` for every fixture via `Promise.all` and returns `SeedOutcome[]`.
- `moduleFixture` (exported): `{ seed: seedNoteCollection }`, the module's entry in the `shop` fixture table.

## Relationships
- `scenarios/accounts.ts`: supplies `SEED_ADMIN_ID` and `SEED_EDITOR_ID`, which own the seeded notes.
- `scenarios/seed.ts`: supplies `insertIfAbsent` and the `SeedOutcome` type.
- `src/modules/notes/factories.ts`: supplies `makeNote` and the `PinnedNote` type.
- `src/modules/notes/repository.ts`: supplies `noteRepository`, the target of the inserts.
- `src/types/index.ts`: supplies the `NoteStatus` enum (`published`, `archived`, and the default used for the draft).

## Notes
- Seeding is idempotent. It goes through `insertIfAbsent` with pinned ids, so reruns should not duplicate notes.
- `publishedAt` is set only on published and archived notes.
- Ids and dates are fixed, so the data is deterministic across runs.
- The file does not register itself. Per its comments, `moduleFixture` is collected into `moduleFixtures` (`./module-fixtures`) and run by the furnished seed (also behind `shop`). `npm run regenerate` picks the entry up into a generated fixture table, which finds it through the `moduleFixture` export.
