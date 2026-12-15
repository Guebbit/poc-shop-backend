---
source: src/modules/notes/services/personal-data.ts
source_sha256: 181be18b781913b45a5774c5d028f4539e511fa2ecd7fd70135c32c91a613793
context_sha256: d4b985e98c02eafff3aef8a1070b237977d8365f3553233d6c3ba0479f1fcf6a
generated_at: 2026-12-14T13:03:41.898866+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/services/personal-data.ts

## Purpose
Implements the notes module's personal-data hooks: exporting everything an account owns (`collect`) and erasing it (`erase`). The module declares these on its manifest as `personalData`, so `account` and `users` can call them without importing the notes module. Here the data is the user's notes and their cover images.

## Key elements
- `collectPersonalData(subject)`: Returns every note owned by `subject.userId`, drafts and archived included, shaped by `presentNoteExport`. It reads pages of `MAX_CONFIGURED_PAGE_SIZE` through `readAll`. Sorting is `createdAt` descending, then `_id` ascending. Each note carries its title in the other served languages when one exists.
- `eraseForUser(userId, session)`: Deletes all of the user's notes via `noteRepository.deleteAllOf` inside the erasure transaction. It then removes their `note` translations in the same session. It returns an `AfterErase` step that deletes the cover images from `imageStore`.
- `titlesInOtherLanguages(ids)` (internal): Builds a map of note id → language tag → `{ title }` for every served locale except the fallback locale. It makes one `resolveTranslations('note', ids, [tag])` call per tag, with tags sorted. A note with no stored title gets no entry.

## Relationships
- `../repository` (`noteRepository`): Supplies `findAll`, `normalize` and `deleteAllOf`. `deleteAllOf` returns `{ ids, imageUrls }`.
- `../presenter`: `presentNoteExport` shapes each exported note.
- `@infrastructure/persistence/search`: `readAll` and `MAX_CONFIGURED_PAGE_SIZE` drive the pagination.
- `@infrastructure/persistence/create-repository`: `toObjectId` converts the subject's user id.
- `@kernel/translation`: `resolveTranslations` reads titles for the export. `removeTranslations` deletes them on erase.
- `@infrastructure/i18n`: `listServedLocales` and `getFallbackLocale` pick which languages to export.
- `@kernel/registry`: Provides the `PersonalDataSubject` and `AfterErase` types.
- `@infrastructure/adapters/image-store`: `imageStore` is used to delete the cover image files after commit.
- `module.ts` (the notes module manifest) presumably wires these functions in as `personalData`. The notes `capabilities.test.ts` and the tasks `idempotent-note.test.ts` are listed as related tests.

## Notes
- Cover images are files, so they cannot roll back with the transaction. Their deletion sits in the returned `AfterErase` step, which runs only after commit. The row and translation deletes happen inside the transaction.
- Translations are read one tag at a time, so each answer is that language's own row and nothing falls back to another language. The title is copied only if the row has a `title` field.
- The comment says the export port filters by served languages again, so a draft language cannot leave even if this process's locale list is stale.
