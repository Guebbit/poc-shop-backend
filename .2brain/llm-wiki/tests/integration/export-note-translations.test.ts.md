---
source: tests/integration/export-note-translations.test.ts
source_sha256: 3b8ca697ad3758d3c51e7a478e1fb5cd1662b3f687518f512fa0134d3a4c0522
context_sha256: 617f13ddf031ee544660c97a77de2673f599f4337ba9679be6454a6c4ecdbf67
generated_at: 2026-12-14T15:38:06.606625+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/export-note-translations.test.ts

## Purpose
Integration test for the account data export. It checks that a note's export includes its titles in the languages the site is currently served in, and nothing else about its translations. The flow spans the `account`, `notes` and `locales` modules, which don't depend on each other, so the test lives at the integration level (`// requires-module: account, notes, locales`). It imports `@tests/contract`, so the strict contract judge reads the downloaded export document.

## Key elements
- `setupTestDb()`: sets up the test database.
- `beforeEach`: resets domain events, calls `registerModules(enabledModules)`, and gives `localeService` the translatables from `resolveTranslatables(enabledModules)`.
- `afterEach`: calls `resetServedLanguages()`, waits for `settleInlineExports()` (exports are built in the background), then runs `emptyFileSandbox`.
- `afterAll`: clears the translatables with `localeService.setTranslatables({})`.
- `ITALIAN_TITLE`, `FRENCH_TITLE`, `OTHER_ITALIAN_TITLE`: sentinel strings. The first is expected in the export. The other two must be absent.
- `givenTranslatedNotes()`: the fixture helper.
  - It creates locales `en`, `it` and an inactive `fr`.
  - It authenticates an admin, a customer (`user`) and another user (`customer` role).
  - It creates a published note for the customer and one for the other user.
  - Through `PATCH /locales/translations/note/:id` as admin, it writes Italian and French titles for both notes.
  - It calls `refreshLocaleOverrides()`.
  - It returns the customer, the admin and both note ids.
- Test 1: the customer's export has exactly one note, whose `translations` is `{ it: { title } }`. The serialized text must not contain the French title, the other note's title, the admin's id or email, or the other note's id.
- Test 2: after `setServedLanguages(['it', 'fr'], [])`, the process's list still includes `fr`, but the database has switched it off. The export still contains the Italian title and not the French one.

## Relationships
- `@infrastructure/i18n` (`index.ts`, `overrides.ts`, `served.ts`): provides `refreshLocaleOverrides`, `setServedLanguages` and `resetServedLanguages`. These control the served-language state the export reads.
- `@kernel/registry` and `@kernel/events`: module registration, translatables resolution and domain-event reset.
- `src/modules.ts`: supplies `enabledModules`, imported by relative path.
- `@modules/account/services/export`: `settleInlineExports` waits for the background export to finish.
- `@modules/locales/services`: `localeService` receives the translatables.
- `@modules/locales/tests/factories` and `@modules/notes/tests/factories`: `givenLocale` and `createNote` seed the data.
- `@types`: `NoteStatus`.
- `tests/support/*`:
  - `api.ts`: `api`, `authenticateAs`, `authenticateAsRole`.
  - `account-export.ts`: `requestAndDownloadExport`.
  - `erasure-sweep.ts`: `textOf`.
  - `contract.ts`: the contract judge.

## Notes
- The absence checks lowercase each needle and compare it against `textOf(data)`. The test therefore assumes `textOf` returns lowercased text.
- Test 2 shows that the export decides which languages to read from the database's locale state, not from the in-memory served list.
- Translations are written through the admin HTTP endpoint, not seeded directly, with `origin: 'human'`.
