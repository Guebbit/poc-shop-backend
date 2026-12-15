---
source: src/modules/notes/tests/integration/capabilities.test.ts
source_sha256: b6d12bbfe98935fb6eb204e0bbdc1b69b3d9fcb8768a19e585d8a7c0eeccaed7
context_sha256: e25e787df519d43e9a37b70879cbb2139580264198efa69903b4f34054d20510
generated_at: 2026-12-14T13:05:07.828427+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/integration/capabilities.test.ts

## Purpose
Integration tests that prove the notes module's optional capabilities one at a time: the cover image (`setCover`), personal-data export and erasure, and the writes the `locales` (translation) port makes on the notes collection. It runs against a real test database, with the image store and audit port mocked.

## Key elements
- **Module mocks**
  - `@infrastructure/adapters/image-store` is partly mocked. Only `imageStore.remove` is stubbed, and it resolves `true`. The real `applyImageWriteback` is kept because it is a pure mutation.
  - `@infrastructure/observability/audit` is replaced by `auditPortMock()` from `@tests/ports`.
- **`setupTestDb()`** sets up the database for the file.
- **`afterEach`** resets state after each case:
  - It unregisters the translation port.
  - It calls `resetServedLanguages()`.
  - It runs `jest.restoreAllMocks()` and `jest.clearAllMocks()`, so a failing assertion can't leak a spy into the next case.
- **Helpers**
  - `someone()` returns a fresh owner with an `id` and `email`.
  - `image(name)` builds the three upload fields: `imageUrl`, `thumbnailUrl` and `pendingImageKey`.
- **`describe('setCover')`**
  - It stores the URL and thumbnail and emits `NOTE_COVER_CHANGED` through the audit port.
  - It removes the replaced cover from the image store, and never the new one.
  - It still saves the cover when the post-commit image hand-off fails. A `pendingImageKey` with nothing quarantined under it triggers the failure. The test expects an error log with the message `Post-commit step failed: image enqueue.`
  - It returns 404 for another user's note and leaves `imageUrl` unchanged.
- **`describe('personal data')`**
  - `collectPersonalData` exports all of the subject's notes, drafts included, and none of anyone else's.
  - Titles in the other served languages are attached as `translations`:
    - It makes one `resolve` call per language, with a single-language chain.
    - It does not ask for the fallback locale.
    - A note with no stored translation gets no `translations` key.
  - With no translation port registered, no `translations` key appears.
  - Lists longer than one page are fully read. 101 notes produce two `resolve` calls for `it`, one page of 100 and one of 1.
  - A subject with no notes gets `[]`.
  - `eraseForUser`, run inside `withTransaction`, deletes only the subject's rows. It calls the port's `removeAll('note', ids, session)` once, with only the subject's note ids. The cover files are not removed until the returned after-commit step runs.
- **`describe('the writes `locales` makes on this …')`** is the third block. Its contents are not shown in this excerpt.

## Relationships
- **`../../services` (`noteService`)** and **`../../services/personal-data`** (`collectPersonalData`, `eraseForUser`) are the code under test.
- **`../../repository` (`noteRepository`)** is used to save, count and find notes when checking the effects of erasure.
- **`../../audit` (`notesAuditActions`)** supplies the expected audit action.
- **`@infrastructure/observability/audit`** is mocked, and `observePort` spies on `emitAuditEvent`.
- **`@infrastructure/runtime/database` (`withTransaction`)** provides the session for the erasure test.
- **`@kernel/translation`** provides `registerTranslationPort` and the `TranslationPort` type. Tests register stubbed `resolve` and `removeAll` ports built with `asStub`.
- **`@infrastructure/i18n`** (`setServedLanguages`, `resetServedLanguages`, `getFallbackLocale`) controls which languages are served. The `catalog.ts` and `served.ts` files sit in the same i18n area.
- **`@infrastructure/adapters/logger`**: `logger` is spied on to check the hand-off failure log.
- **`../factories`** supplies `createNote` and `fieldOf`.
- **`@tests/callers`** (`callerContextAs`), **`@tests/ids`** (`MISSING_ID`) and **`@types`** (`NoteStatus`) are also imported.

## Notes
- Each test relies on `afterEach` to unregister the translation port, reset the served languages and restore spies. A new test that touches these should depend on that cleanup rather than do its own.
- Ownership is enforced as "not found": `setCover` on a stranger's note gives 404, not 403.
- `MISSING_ID` is imported, but it is not used in the visible part of the file.
