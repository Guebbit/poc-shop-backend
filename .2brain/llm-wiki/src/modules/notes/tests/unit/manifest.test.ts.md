---
source: src/modules/notes/tests/unit/manifest.test.ts
generated_at: 2026-12-14T13:06:51.025111+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/unit/manifest.test.ts

## Purpose
Unit tests for the notes module manifest (the default export of `module.ts`). They check what the manifest hands to the application: the public webhook projection, translatable fields, image targets, personal-data declaration, and rate-limit list. The file's header says these are the pieces `account` and `users` call without importing this module.

## Key elements
- **`describe('the note manifest')`** asserts the following:
  - `module.name` is `'notes'`, and the only mount `basePath` is `/notes`.
  - `module.publicEvents[NOTE_PUBLISHED].toPublicEvent(...)` turns a stubbed event into `{ eventType: 'note.published', data: { noteId, title } }`. The owner's `userId` is deliberately left out.
  - `module.translatables.note` exposes only `title` in `fieldRules.shape`, and its `collection` is `'notes'`.
  - `module.imageTargets` has exactly one key, `'notes'`.
  - The first `module.personalData` entry has `section: 'notes'` and an `erase` function, so both export and erasure are declared.
  - `module.rateLimits` is the same object (`toBe`) as `notesRateLimits`.
- **`describe('the creation budget')`** checks the first entry of `notesRateLimits`:
  - `environmentVariable` is `NODE_NOTE_RATE_LIMIT_MAX`.
  - `keyedBy` is `'the authenticated account'`.
  - `skipSuccessfulRequests` is undefined, so successful requests count against the budget.
  - `audited` is `true`.

## Relationships
- `src/modules/notes/module.ts`: the manifest under test, imported as `module`. Its `name`, `mounts`, `publicEvents`, `translatables`, `imageTargets`, `personalData` and `rateLimits` are asserted on.
- `src/modules/notes/events.ts`: supplies `NOTE_PUBLISHED`, used to look up the public event projection.
- `src/modules/notes/rate-limits.ts`: supplies `notesRateLimits`, checked by identity against `module.rateLimits` and inspected for the creation budget's settings.
- `tests/support/stub.ts` (imported as `@tests/stub`): `asStub<never>` builds a partial event payload that is passed to `toPublicEvent`.

## Notes
- The tests are pure unit tests with no I/O. The event payload is a cast stub, not a real event.
- The image-target test comment refers to a "digest job" that names the key `notes`. That job is not visible in this file.
