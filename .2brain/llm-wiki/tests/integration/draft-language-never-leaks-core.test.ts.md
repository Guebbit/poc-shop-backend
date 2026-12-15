---
source: tests/integration/draft-language-never-leaks-core.test.ts
source_sha256: 9e013f5b073624b42f6dbd2cc84cd0cba3bb10cfee6b6b792ac7953718e8111b
context_sha256: 39877678e7a0fa320c9cedd915e3ab1168ab5ec80b851e0b041cb4ab026555b3
generated_at: 2026-12-15T06:39:32.402676+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/draft-language-never-leaks-core.test.ts

## Purpose
Integration test that guarantees a draft (inactive) language's note translation is stored and visible to the editor, but never leaks to visitors or customers. It is the "core" twin of `draft-language-never-leaks.test.ts`, which covers the shop's back-in-stock mail/event and the product service's copied names. This file covers the notes module's own doors: the editor's translations endpoint and the public note read.

## Key elements
- `setupTestDb()`, called at module level, sets up the test database.
- `beforeEach` / `afterAll`:
  - `beforeEach` resets domain events, calls `registerModules(enabledModules)`, and gives `localeService` the translatables from `resolveTranslatables(enabledModules)`.
  - `afterAll` clears the translatables with `setTranslatables({})`.
- `DRAFT_TITLE` (`'Tazza segreta'`) is the secret string every test looks for.
- `noteWithDraftFrench()` is the fixture. It creates the `en` and `it` locales and an inactive `fr` locale. It then creates a published note titled "Blue mug" and stores translations through `localeService.updateEntityTranslations`: a live Italian title ("Tazza blu") and the draft French title. It returns the note id.
- Test groups:
  - **every reader but the editor**:
    - For `en`, `it` and `fr`, a visitor's and a customer's `GET /notes/:id` response must not contain `DRAFT_TITLE`.
    - After `localeService.activateLanguage('fr')`, the same request with `Accept-Language: fr` returns the French title.
  - **the editor**: an admin's `GET /locales/translations/note/:id` returns 200 and lists the `fr` row with `fields: { title: DRAFT_TITLE }`.
  - **staff preview**: an admin's `GET /notes/:id` in `fr` returns 200. A visitor's `fr` read after the preview equals the one before it, and neither contains the draft title.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`) and `@tests/http` (`tests/support/http.ts`): provide DB setup, the `api()` HTTP client, and the `authenticateAs` and `authenticateAsRole` helpers.
- `@modules/users/tests/factories`, `@modules/notes/tests/factories` and `@modules/locales/tests/factories`: provide `createUser`, `createNote` and `givenLocale`.
- `@modules/locales/services` (`localeService`): used to write translations, activate a language, and set translatables.
- `@kernel/registry` and `@kernel/events`: used for module registration, translatable resolution, and resetting domain events between tests.
- `src/modules` (`enabledModules`): the module list registered for the test.
- `@types` (`src/types/index.ts`): supplies `NoteStatus`, used to create the note as published.

## Notes
- The draft state is modeled as a locale created with `{ active: false }`. Activating it in the test is what makes the translation visible.
- The preview test checks the served response and not any cache directly. It asserts that a staff read does not alter what the visitor receives afterwards.
