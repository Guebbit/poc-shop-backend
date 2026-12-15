---
source: src/modules/locales/tests/integration/translations-core.test.ts
source_sha256: 6cff688634b06ba5f90ce6fdacca443e6a07addabed53ce642aa63eb2dd263aa
context_sha256: df0dd60707985a35b381cb8c2be0634b0e0d9edb90855dfe8c2e7c2bdcf3cf6e
generated_at: 2026-12-14T12:56:15.574922+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/integration/translations-core.test.ts

## Purpose
Integration test, run against a real MongoDB, for the translator's door on the locales service: `getEntityTranslations` and `updateEntityTranslations` (the visible part also touches `replaceEntityTranslations`). It uses the core `note` entity as the translatable target. It is the "core twin" of `translations.test.ts`, which covers the shop product (a second translatable field, so the field-by-field merge-patch rules live there). The same branches are proved here so the door stays covered when the shop modules are stripped.

## Key elements
- **Setup**
  - `setupTestDb()` provides the real database.
  - `jest.mock` of the audit port swaps in `auditPortMock()`.
  - `beforeAll` calls `localeService.setTranslatables(resolveTranslatables(enabledModules))`, so the real registered note target is used. `afterAll` resets it to `{}`.
  - `beforeEach` registers the default language through `givenLocale('en')`.
- **Helpers**
  - `FALLBACK = 'en'` is the default language.
  - `leftoverDefaultRow` writes a default-language row straight through `translationRepository.upsertEntityLocale`. This simulates a stale row, because the service refuses to write one.
  - `createEntity` creates a note owned by a random user id.
- **`getEntityTranslations` cases**
  - An unregistered entity type returns 404.
  - A nonexistent entity returns 404.
  - A note with no rows returns an empty list. The note's own text is the `source`, with a digest from `deriveSourceDigest`.
  - Rows are sorted by locale and never include the default language.
  - A row is flagged `outdated` only after the entity's text changes. The test edits the note via `readNote`/`saveNote`.
- **`updateEntityTranslations` cases**
  - An unregistered entity type returns 404.
  - An unknown locale returns 422.
  - A nonexistent entity returns 404 and writes no rows.
  - A malformed id rejects before any row is written.
  - A failing `markEdited` (the "tag bump") writes no row, since the two share one transaction.
  - A race where the owner is deleted mid-save, run with `it.each` for PATCH (`updateEntityTranslations`) and PUT (`replaceEntityTranslations`). It expects no row in the `translations` collection, a 404, and no `ADMIN_TRANSLATION_UPDATED` audit event.
  - Drafting content in an inactive locale succeeds, and the editor lists it.
  - A further case about not serving a draft locale's text starts after the visible portion.

## Relationships
- `@modules/locales/services` (`localeService`): the system under test.
- `@modules/locales/repository`: supplies `deriveSourceDigest`, `translationRepository` (direct writes and reads of rows), and `localeRepository`.
- `@modules/locales/model` (`localeModel`) is imported.
- `@modules/locales/tests/factories` (`givenLocale`) creates locales.
- `@modules/notes/tests/factories` (`createNote`, `readNote`, `saveNote`) builds and edits the entity.
- `@kernel/registry` (`resolveTranslatables`) and `src/modules.ts` (`enabledModules`) provide the real translatable targets. The tests override individual targets' `markEdited` to inject failures or races.
- `@modules/locales/audit` (`localeAuditActions`) and `@infrastructure/observability/audit` (`emitAuditEvent`) are used to assert that no audit event is emitted on the race path.
- `@tests/setup-test-db`, `@tests/ports` (`observePort`, `auditPortMock`) and `@tests/callers` (`testCallerContext`) are shared test support.

## Notes
- Tests that swap in a modified translatable target restore the real one afterwards. The race test does this in `finally`. The tag-bump test restores it only on the success path, after the assertions.
- Importing the notes factories rather than the notes repository is deliberate. The comment cites `tests/cross-cutting/translatable-targets.test.ts` as guarding against hidden cross-module coupling.
- The race test deletes the owner outside the save's session so the delete commits first. It checks the `translations` collection count directly, because a 404 alone proves nothing (`getEntityTranslations` also answers 404 for a gone owner).
- The malformed-id test expects a thrown rejection (a `BSONError` that the controller turns into a 422). Its point is the ordering: the rejection comes before any write.
- `en` is assumed to be the default language in every environment the suite runs in.
