---
source: src/modules/notes/tests/integration/translations.test.ts
source_sha256: 10677065ce8aee6fb0e5ad97a7dbe82b3e5943b0cd121b7dc1195f7a8fc3feb7
context_sha256: fde5ff8367c5702c7ce9a62cbf7b8d8cdc6383d245a15aac4d5bc84d129a19dc
generated_at: 2026-12-14T13:05:58.058346+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/notes/tests/integration/translations.test.ts

## Purpose
Integration tests that exercise the notes module's translatable `title` end to end through the `/locales` API. They cover the following:
- The module registering itself as a translatable entity type.
- Rejection of the default language (the row's own title is the default).
- Storage of other languages without touching the row's title.
- Reading and searching notes in the request's language.

## Key elements
- **`setupTestDb()`**: sets up the test database.
- **`beforeAll` / `afterEach` / `afterAll`**: register `localeService.readLocaleOverlay()` as the locale override provider. They reset overrides after each test and unregister the provider at the end.
- **`registerLanguage(bearer, language)`**: registers a language through the real `POST /locales` route, because a translation slot needs a real `locales` row.
- **`adminWithLanguages()`**: signs in as admin and registers `en` (the fallback) and `it`.
- **`publishedWithItalian(italianActive)`**: creates a published note titled "Hello" with an Italian "Ciao" translation. It optionally deactivates `it` first, then calls `refreshLocaleOverrides()`.
- **`noteWithItalian(...)`**: creates a published note owned by a given user with an Italian title (and optional `body`/`status`), saves the translation through the real route (expecting 200), and refreshes the overrides.
- **`found(response)`**: extracts the result ids and `meta.totalItems` from a search response.
- **`describe('translating a note’s title through /locales')`** covers these cases:
  - `PATCH /locales/translations/note/:id` refuses `en` (422, `details.field = 'en'`) and leaves the title unchanged.
  - Another language is stored (200) while the row's title stays as is.
  - A non-translatable field (`body`) gets 422.
  - A null title, a title over 200 characters, or a title of only spaces gets 422 with `details.field = '<locale>.title'`.
  - The title is stored trimmed.
  - An unknown note id gets 404.
- **`describe('reading a note in the request’s language')`** covers these cases:
  - `Accept-Language: it` resolves the title for anyone when `it` is active.
  - A draft (inactive) language is previewed only by staff, with `Content-Language: it` and `Cache-Control: private, no-store`. Visitors get the English title with `Content-Language: en`.
  - The list endpoint also resolves titles.
- **`describe('searching by a translated title')`** covers these cases:
  - The `searchers` table runs the same checks against `GET /notes?text=` and `POST /notes/search`. An Italian title is found in `it` but not in `en`.
  - The note is still found by its own title and by its body while in Italian.
  - Permissions: a role limited to its own notes (`support`) does not find another person's note by its Italian title, but does find its own note.

## Relationships
- `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`, `overrides.ts`): provides `registerLocaleOverrideProvider`, `refreshLocaleOverrides` and `resetLocaleOverrides`, which control the served locale overlay.
- `@modules/locales` (`src/modules/locales/index.ts`): provides `localeService`, whose `readLocaleOverlay()` is the override provider the tests plug in. The `/locales` routes under test belong to this module.
- `../factories` (`src/modules/notes/tests/factories.ts`): supplies `createNote` and `fieldOf`, which reads a stored field directly from the database.
- `@types` (`src/types/index.ts`): supplies `NoteStatus`.
- `@tests/http` (`tests/support/http.ts`): supplies `api`, `authenticateAs` and `authenticateAsRole`.
- `tests/support/api.ts`: not referenced directly in the visible content.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): supplies `setupTestDb`.

## Notes
- Translations are always written through the real HTTP route, not inserted directly.
- Overrides are only served after `refreshLocaleOverrides()`, so tests call it after saving a translation.
- Search tests assert that translation matching does not widen what the caller is allowed to read.
