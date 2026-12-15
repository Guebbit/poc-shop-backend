---
source: src/modules/notes/tests/unit/domain.test.ts
source_sha256: 6bd1c418daaead6c40f2fb11c27263813670e35a889455de95ad141bcdb0a482
context_sha256: 74a9871df326ea5641ca2b0761917e6956d558c27d892ddcb62fb2abb07991e3
generated_at: 2026-12-14T13:06:25.401570+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/unit/domain.test.ts

## Purpose
Database-free unit tests for the notes module's lifecycle rules: which events each `NoteStatus` permits, what status results from each event, when `publishedAt` gets stamped, and the body-length ceiling. It pins the domain's behavior so rule changes surface as test failures.

## Key elements
- **`initialNoteStatus`**: must equal `NoteStatus.draft`.
- **`canApply(event, status)`**:
  - Allowed: `publish` from draft; `archive` from draft or published; `unarchive` from archived.
  - Refused: every other event/status pair. A published note is withdrawn by archiving it, not by republishing.
- **`statusAfter(event)`**: `publish` gives published, `archive` gives archived, and `unarchive` gives draft.
- **`isPublished(status)`**: true only for `published`. The test checks this across all `NoteStatus` values.
- **`shouldStampPublishedAt(status, publishedAt)`**:
  - True only when the status is published and no stamp exists yet.
  - False if a stamp is already present, and false for draft or archived.
- **`fitsBodyLength(body, max)`**: inclusive ceiling. A body exactly at the limit passes and one character over fails.
- **`noteActionsFor(status, permissions)`**:
  - Returns `{ publish, archive, unarchive, update, delete }`.
  - The three lifecycle flags follow the status. Draft opens publish and archive, published opens archive, and archived opens unarchive.
  - `update` and `delete` pass through from the caller's permissions.
  - A caller with `update: false, delete: false` gets every flag false.

## Relationships
- Imports `canApply`, `noteActionsFor`, `fitsBodyLength`, `initialNoteStatus`, `isPublished`, `shouldStampPublishedAt` and `statusAfter` from `../../domain`, which resolves to `src/modules/notes/domain/index.ts`. The lifecycle rules being tested live in the neighboring `src/modules/notes/domain/lifecycle.ts`.
- Imports the `NoteStatus` enum from `@types` (`src/types/index.ts`) for the status values it feeds in and expects back.

## Notes
- The tests use `it.each` tables covering both allowed and refused transitions.
- The `noteActionsFor` tests only exercise a caller with both `update` and `delete` true, or both false. Mixed permissions are not tested.
