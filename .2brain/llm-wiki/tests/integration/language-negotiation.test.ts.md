---
source: tests/integration/language-negotiation.test.ts
source_sha256: c0f3d2268475eb360f22a1c76b57b47a364d6376e72ee47c08e8720c8e88c69a
context_sha256: 4e09054b79430a10bdfe029271c1dff6c62759defe1d3d98c97c56de5146d88a
generated_at: 2026-12-14T15:42:30.565920+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/language-negotiation.test.ts

## Purpose
Integration test suite checking that one language is chosen per request, from all currently switched-on languages, and that every place following that choice agrees: note text, search, the `Content-Language` header, the API's own messages, the locale a signup saves, and behavior when an admin toggles a locale. It drives the real routes using Spanish (database rows only, no deployed dictionary file) and Italian (deployed file, then switched off). It sits at the top level because it spans locales, notes and account modules. Product-specific language search lives in `src/modules/products/tests/integration/language-search.test.ts`.

## Key elements
- **Setup hooks**: `setupTestDb()` provisions the DB. `beforeAll` registers a locale override provider (reading the locale overlay from `localeService`). `afterEach` calls `resetLocaleOverrides()`. `afterAll` unregisters the provider.
- `ENGLISH_NOT_FOUND`: `translator('en')('notes.not-found')`, the expected fallback wording for the 404 message.
- `publishedNote(title)`: creates a fresh user and a published note owned by them.
- `givenSpanishNote(title, spanishTitle)`: registers the `es` locale via `givenLocale`, creates a published note, upserts a Spanish `title` translation through `translationRepository.upsertEntityLocale`, then calls `refreshLocaleOverrides()` (simulating the refresh timer). It returns the note id.
- **`describe('a language that exists only as database rows')`**: tests that:
  - Spanish note text is served.
  - `Content-Language` is `es`.
  - API error messages fall back to English, key by key.
  - Signup with `Accept-Language: es` saves `locale: 'es'` on the user (checked via `userModel`).
  - English and Spanish responses don't leak into each other.
  - Deactivating via `POST /locales/es/deactivate` takes effect immediately.
  - Reactivating via `/locales/es/activate` takes effect immediately.
  - `POST /locales` with an active locale takes effect without waiting for the timer.
- **`describe('a language with a deployed file that an admin switches off')`**: Italian is served before deactivation and falls back to `en` afterwards. `GET /locales/it/dictionary` returns 404 for an inactive locale.
- **`describe('an admin and a language that is switched off')`**: an admin whose `Accept-Language` lists the disabled `es` first is answered in it. With `en, es;q=0.5`, the admin is answered in the live pick (`en`).

## Relationships
- Uses `@tests/http` (`api`, `authenticateAs('admin')`), `@tests/contract`, and `@tests/setup-test-db` for request and DB scaffolding.
- Uses the factories `createUser` and `PLAIN_PASSWORD` (users), `createNote` (notes) and `givenLocale` (locales) to build fixtures, plus the `NoteStatus` enum from `@types`.
- Reads `userModel` (`src/modules/users/model.ts`) and writes translations via `translationRepository` (`src/modules/locales/repository.ts`) directly.
- Imports `localeService` from `src/modules/locales/services` to supply the override provider, and uses `registerLocaleOverrideProvider`, `refreshLocaleOverrides`, `resetLocaleOverrides` and `translator` from `@infrastructure/i18n`.

## Notes
- Overrides are reset after each test, but the provider stays registered for the whole file and is cleared only in `afterAll`.
- Tests that need the served language list to include DB-only locales must call `refreshLocaleOverrides()` (done in `givenSpanishNote`). Tests via the admin routes (activate, deactivate, create) assert that these take effect without it.
- The `it` test seeds a locale and translation but never refreshes before the first request, so it relies on the Italian deployed file being active.
