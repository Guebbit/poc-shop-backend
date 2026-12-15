---
source: src/modules/notes/tests/unit/manifest.test.ts
source_sha256: f6dc17c3ffede296651c7bb2a2f64a6a8e1611f03eb24fc25b491c4fdd0239a9
context_sha256: 4625c9b40f916cc7b0e3a85a55c4df94d272a010d6d1ea2cd6571ffccc7c99bd
generated_at: 2026-12-15T06:18:02.605790+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/unit/manifest.test.ts

## Purpose
Unit tests for the notes module manifest (the default export of `module.ts`). They check what the manifest exposes to the application: its name and mount path, the public webhook event projection, translatable fields, image targets, personal-data declarations, and the rate-limit list. The file's header says these are the pieces that `account` and `users` call without importing the notes module.

## Key elements
- **`describe('the note manifest')`** has these tests:
  - **Name and mount:** `module.name` is `'notes'`, and the only mount `basePath` is `/notes`.
  - **Public event projection:** `module.publicEvents[NOTE_PUBLISHED].toPublicEvent(...)` turns a payload (`noteId`, `userId`, `title`) into `{ eventType: 'note.published', data: { noteId, title } }`. The owner's `userId` is deliberately left out.
  - **Translatables:** `module.translatables.note.fieldRules.shape` has only the key `title`, and the `collection` is `'notes'`.
  - **Image targets:** `module.imageTargets` has exactly one key, `'notes'`. The test title says this is the key the digest job names.
  - **Personal data:** the first `module.personalData` entry has `section: 'notes'` and an `erase` function, so it declares both an export and an erasure.
  - **Rate limits:** `module.rateLimits` is the same reference as `notesRateLimits`.
- **`describe('the creation budget')`** checks the first entry of `notesRateLimits`:
  - `environmentVariable` is `NODE_NOTE_RATE_LIMIT_MAX`.
  - `keyedBy` is `'the authenticated account'`.
  - `skipSuccessfulRequests` is undefined. The test title reads this as the budget being spent by success.
  - `audited` is `true`.

## Relationships
- `src/modules/notes/module.ts`: the manifest under test, imported as the default export.
- `src/modules/notes/events.ts`: provides `NOTE_PUBLISHED`, used as the key into `publicEvents`.
- `src/modules/notes/rate-limits.ts`: provides `notesRateLimits`, which is compared with the manifest's `rateLimits` property and inspected directly.
- `tests/support/stub.ts` (imported as `@tests/stub`): `asStub<never>` lets the partial event payload pass type-checking.

## Notes
- The projection test uses a payload cast through `asStub<never>`, so it is not type-checked against the real event type.
- The `personalData` test casts the array to `{ section: string; erase?: unknown }[]` and reads only the first entry.
