---
source: src/modules/locales/tests/integration/repository.test.ts
source_sha256: 7803e187809ae146a74f46e5fb57921f0fdf19ee940a54cfb6c78e520b0c33a8
context_sha256: 9870db181cd83382859fc2e7fd6ea6ec8cf5bec068e454113ed14f7fcaad00de
generated_at: 2026-12-14T12:56:04.580379+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/tests/integration/repository.test.ts

## Purpose
Integration tests for the locales module's write paths, run against a real Mongo database. The properties covered would pass trivially against an in-memory fake: the revision counter moving with each write, a cascade across two collections, and an import's effect on rows it was not given. No HTTP or auth is involved.

## Key elements
- **`setupTestDb()`**: called at module level to provision the test database.
- **`FALLBACK`**: constant `'en'`, the deployment's fallback locale (see `.env-example`).
- **`givenLanguage(tag, entries?, overrides?)`**: creates a locale via `localeRepository.create(makeLocale(...))`. It then creates one frontend-app entry per `entries` pair.
- **`givenEntry(locale, app, key, value)`**: creates one entry in a chosen app, bypassing the service.
- **`valuesOf(tag)`**: returns a `Map` of key to value for a language's frontend entries.
- **`revisionOf(tag)`**: reads the stored `revision`, or `-1` if the locale is not found.
- **`failNextBump()`**: uses `jest.spyOn` to make the next `localeModel.findOneAndUpdate` throw `'bump failed'`.
- **Test groups**:
  - *"an entry write and its bump are one transaction"*: when the bump fails, `createEntry`, `saveEntryValue` and `removeEntry` each leave the data unchanged.
  - *"the revision counter"*:
    - It rises by 1 on add, edit and remove.
    - It rises once for a whole import.
    - It does not move on a repeated identical edit, a no-change import, or reads (`readMessages`, `searchEntries`).
    - Other languages are unaffected.
  - *"importEntries"*:
    - Checks the `created`, `updated` and `removed` counts.
    - Replace mode deletes keys the body did not name.
    - Merge mode keeps them.
    - An empty replace empties the language.
    - Only the target language is touched.
    - A failed `deleteMany` rolls back the upserts.
  - *"deleting a language"*: begins with `localeService.removeLanguage('es')` removing the language and its entries, returning `{ removedEntries, removedTranslations }`. The rest of the group is not covered here.

## Relationships
- `src/modules/locales/factories.ts`: `makeLocale` and `makeLocaleEntry` build the fixtures.
- `src/modules/locales/repository.ts`: `localeRepository`, `localeEntryRepository` and `translationRepository` are the code under test. Methods used include `createEntry`, `saveEntryValue`, `removeEntry`, `importEntries`, `listKeys`, `listEntries` and `findByTag`.
- `src/modules/locales/model.ts`: `localeModel` and `localeEntryModel` are spied on to inject failures. `LocaleDocument` is imported as a type.
- `src/modules/locales/services/index.ts`: `localeService` is used for `readMessages`, `searchEntries` and `removeLanguage`.
- `src/modules/locales/tests/unit/apps.fixture.ts`: supplies the `FRONTEND` and `BACKEND` app identifiers.
- `tests/support/setup-test-db.ts`: imported as `@tests/setup-test-db`, it provides `setupTestDb`.

## Notes
- The revision counter is the client's only staleness signal, so each write path has its own assertion rather than one generic "writing bumps it".
- The replace and merge import tests are deliberately a pair, because either alone would pass against an implementation that ignores the flag.
- The failure-injection tests rely on `jest.restoreAllMocks()` in `afterEach`. They are written as atomicity checks: a stale import must not slip past the `If-Match` fence.
- A replace import with an empty body empties the language. The file's comment says this is why the route is protected by an admin token and an audit record.
