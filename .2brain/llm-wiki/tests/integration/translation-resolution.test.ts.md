---
source: tests/integration/translation-resolution.test.ts
source_sha256: cae29de42c2fbb204778e781c0e5d8ec7d81c5a7a0c492d558c7466f499c5115
context_sha256: afdcf920f15ca8bae05e65bb2a91d672830b43e7c3844f41f67cf63e7336255b
generated_at: 2026-12-14T15:52:09.734957+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/translation-resolution.test.ts

## Purpose
Integration tests verifying that note reads resolve to the caller's negotiated language (via `Accept-Language`) for both single-note and list endpoints. The list case is described as resolving a whole page in one batched query. It lives at the top level rather than under a module's `tests/` because it spans the notes read path and a row owned by the `locales` module.

## Key elements
- `setupTestDb()` – called at module level to set up the test database.
- `FALLBACK` – constant `'en'`, the fallback locale (the comment points to `.env-note`).
- `publishedNote(title, ownerId?)` – helper that creates a published note, using the given owner or a freshly created user.
- `givenTranslation(noteId, locale, title)` – helper that stores a translation through `translationRepository.upsertEntityLocale('note', ...)` with source `'human'`. It passes the extra argument `'digest'` for non-fallback locales and `undefined` for the fallback.
- `GET /notes/:id` tests:
  - `Accept-Language: it` returns the Italian title.
  - An untranslated note falls back to the source title.
  - `it-CH` resolves to the base language `it`.
- `GET /notes` tests (authenticated as `admin`):
  - Every item on the page is translated.
  - Translated and untranslated items can be mixed on one page, with the untranslated one keeping its source title.

## Relationships
- `src/modules/locales/repository.ts` – supplies `translationRepository`, used to seed translations.
- `src/modules/locales/tests/factories.ts` – `givenLocale('it')` registers the locale before translations are used.
- `src/modules/notes/tests/factories.ts` – `createNote` builds the note fixtures.
- `src/modules/users/tests/factories.ts` – `createUser` creates note owners.
- `src/types/index.ts` – the `@types` alias import; supplies `NoteStatus`, used to mark notes as published.
- `tests/support/http.ts` – provides `api()` for requests and `authenticateAs()` for the bearer token and user.
- `tests/support/contract.ts` – imported for its side effects only.
- `tests/support/setup-test-db.ts` – provides `setupTestDb`.
- `tests/support/api.ts` – not imported directly by this file.

## Notes
- Imports use aliases (`@tests/...`, `@modules/...`, `@types`).
- The "one query" claim appears only in the header comment and `describe` titles. No test asserts query count; the tests check the resulting titles only.
- The `'digest'` argument to `upsertEntityLocale` is not explained in this file.
- Only the first test, the region-tag test, and the page tests call `givenLocale('it')`. The untranslated-fallback test does not.
- Product free-text translation search is covered elsewhere, in `src/modules/products/tests/integration/translation-search.test.ts`.
