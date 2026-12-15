---
source: tests/integration/draft-language-never-leaks-core.test.ts
generated_at: 2026-12-14T15:36:18.458831+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/draft-language-never-leaks-core.test.ts

## Purpose
Integration test asserting that note text translated into a *draft* (inactive) language is stored and visible to the editor, but never reaches visitors or customers. It is the "core" twin of `draft-language-never-leaks.test.ts`, which covers the shop's back-in-stock mail/event and the product service's copied names. This file covers the notes module's own endpoints.

## Key elements
- `setupTestDb()` – sets up the test database for the suite.
- `beforeEach` / `afterAll` – reset domain events, call `registerModules(enabledModules)`, and feed `resolveTranslatables(enabledModules)` to `localeService.setTranslatables`. The `afterAll` resets translatables to `{}`.
- `DRAFT_TITLE` – the string (`'Tazza segreta'`) that must never leak.
- `noteWithDraftFrench()` – fixture helper. It creates locales `en`, `it` and an inactive `fr`, plus a published note titled "Blue mug". It then writes `it` and `fr` translations via `localeService.updateEntityTranslations`, and returns the note id.
- Test groups:
  - **every reader but the editor** – for `en`, `it` and `fr`, an anonymous visitor's and a `customer`'s `GET /notes/:id` responses never contain the draft title. After `localeService.activateLanguage('fr')`, the same request with `Accept-Language: fr` returns the draft title.
  - **the editor** – an admin's `GET /locales/translations/note/:id` returns 200 and includes the `fr` row with the draft title.
  - **staff preview** – an admin read with `Accept-Language: fr` returns 200. A visitor's read before and after it returns identical bodies, and neither contains the draft title.

## Relationships
- `tests/support/setup-test-db.ts`, `tests/support/http.ts` – DB setup, the `api()` supertest-style client, and the `authenticateAs` / `authenticateAsRole` auth helpers.
- `src/modules/users/tests/factories.ts`, `src/modules/notes/tests/factories.ts`, `src/modules/locales/tests/factories.ts` – `createUser`, `createNote`, `givenLocale` build the fixtures.
- `src/modules/locales/services/index.ts` – `localeService` is used to set translatables, write translations and activate a language.
- `src/kernel/registry.ts` and `src/kernel/events.ts` – module registration, translatable resolution, and domain-event reset between tests.
- `src/modules.ts` – `enabledModules` is the module list registered for the test.
- `src/types/index.ts` – supplies `NoteStatus.published`.

## Notes
- The "staff preview" test guards against a staff read of a draft language altering what is subsequently served to visitors. The comment in the test says the served answer must stay unchanged.
- Locale state is global to the service, so the suite resets translatables in `afterAll` to avoid leaking into other test files.
