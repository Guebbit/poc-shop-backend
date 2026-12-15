---
source: tests/integration/draft-language-preview-core.test.ts
source_sha256: aae21b5d53f82f77620fc4c5cc33ff1c3533060d61d1eb0e48f1d55c0aa867d6
context_sha256: 4d2223b153a8e4360d70910f0253e355683461579ec9084e8416806a53387e43
generated_at: 2026-12-14T15:36:52.843632+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/draft-language-preview-core.test.ts

## Purpose
Integration tests for draft-language preview on a core entity, the note. Staff whose credential holds `display:Locale` can read a note's text in a draft (inactive) language. Every other caller gets the live-language answer. It is the "core twin" of `draft-language-preview.test.ts`, which covers the shop's cached catalogue. That file proves the shared-cache half of the rule. This one proves the preview half: who sees the draft, in what language, and under which validator.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `beforeAll` / `afterEach` / `afterAll`: register a locale override provider (reading the locale overlay from `localeService`), reset overrides after each test, and unregister the provider at the end.
- `DRAFT_TITLE` (`Hundekorb`) and `LIVE_TITLE` (`Dog basket`): the German draft title and the English live title.
- `givenDraftGerman()`: the fixture. It creates an active `en` locale and an inactive `de` locale, and an author user. It adds a published note titled in English, then upserts a German `note` translation row with only a `title` (source `human`). It calls `refreshLocaleOverrides()` and returns the note id.
- `asking(language, bearer?)`: builds the `Accept-Language` header, plus `Authorization` if a bearer is given.
- Test groups:
  - **Staff credential with only `display:Locale`**:
    - Reads the draft with `Content-Language: de`, `Cache-Control` containing `no-store`, and no `Cache-Status`.
    - Fields the draft lacks (`body`) fall back to the live value, field by field.
    - Replaying the preview's own ETag with `If-None-Match` gives an empty 304 that keeps the ETag and `no-store`.
    - A visitor's ETag does not match the preview, so the response is a 200 with the draft title.
    - With `en, de;q=0.5`, the answer is the live English title.
  - **Everyone else**: an anonymous visitor and a `customer` role both get a 200 with the live title and `Content-Language: en`, even when asking for `de`.
  - **The oracle**: an admin activates `de` via `POST /locales/de/activate`. The visitor's body then equals the earlier preview body, and `Content-Language` is `de`.

## Relationships
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides DB setup/teardown.
- `@tests/http` (`tests/support/http.ts`, `api.ts`): provides `api()`, `authenticateAs` and `authenticateAsRole` for requests and bearer tokens.
- `@tests/credentials` (`tests/support/credentials.ts`): `credentialHolding(['display:Locale'])` mints the limited staff credential.
- `@modules/users/tests/factories`, `@modules/notes/tests/factories`, `@modules/locales/tests/factories`: `createUser`, `createNote` and `givenLocale` seed the data.
- `@modules/locales/repository` (`src/modules/locales/repository.ts`): used to write the draft German translation row for the note.
- `@modules/locales/services` (`src/modules/locales/services/index.ts`): supplies the locale overlay that the override provider reads.
- `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`): `registerLocaleOverrideProvider`, `refreshLocaleOverrides` and `resetLocaleOverrides` manage the in-process override state.
- `@types` (`src/types/index.ts`): supplies the `NoteStatus` enum used to publish the seeded note.

## Notes
- The note's item read is private by design, so cache behaviour is not tested here. This file only checks that preview responses carry `no-store` and no `Cache-Status`.
- `refreshLocaleOverrides()` must run after seeding, and `resetLocaleOverrides()` runs after each test, so tests don't leak overrides into each other.
- The oracle test treats the preview as the expected output: once the language is activated, the visitor must read exactly what the previewer saw.
