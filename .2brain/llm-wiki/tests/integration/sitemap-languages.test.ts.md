---
source: tests/integration/sitemap-languages.test.ts
source_sha256: ba63ed921e620076c6e6349cbbbd64fe56efbb5f3ea3260a0e13917ae04e9263
context_sha256: 33148b1d930ceece3d3f069a32ca140239a2f3a7f3e117b1f82c13e3c7c133f3
generated_at: 2026-12-14T15:50:16.812527+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/sitemap-languages.test.ts

## Purpose
Integration tests showing that the sitemap's languages follow the `locales` module. Writing a language through its service, or switching one off, changes every sitemap address and alternate link. The file lives here rather than in the sitemap module because it depends on `locales`, and stripping that module must not silently delete the sitemap's own tests. It covers only what every tier has (static pages and notes); the products half is in `tests/integration/sitemap-products.test.ts`.

## Key elements
- `setupTestDb()` and a `beforeEach` that calls `resetServedLanguages()`, `resetDomainEvents()` and `registerModules(enabledModules)`. The served-language list is process memory, so this stops languages leaking between cases.
- `givenServedLocale(...)` wraps `givenLocale` and then calls `refreshLocaleOverrides()`. `givenLocale` only writes the row. The served list updates only after the overlay refresh that a real language write triggers.
- `FRONTEND` is the frontend origin the test environment points links at (`http://localhost:8080`).
- `entriesOf(path)` fetches a sitemap path through `api()`, asserts a 200 status, and parses the body with `sitemap`'s `parseSitemap`. Malformed XML therefore fails the test.
- `GET /sitemap/pages-{page}.xml` tests:
  - With `NODE_DEFAULT_LOCALE=de` and `de` deactivated, `x-default` points at the first active language (`en`).
  - A switched-off language (`it`) that has a deployed file is absent from every address and alternate.
  - A language created through `localeService.createLanguage` is listed when active (`de`) and omitted when `active: false` (`fr`).
- `GET /sitemap/notes-{page}.xml` test: a published note appears once per active language (`en`, `it`), with every alternate plus `x-default`.

## Relationships
- `@tests/setup-test-db`, `@tests/http` and `@tests/environment` supply the test DB, the HTTP `api()` client, and `withEnvironmentOverrides`.
- `@modules/locales` (`localeService`) and `@modules/locales/tests/factories` (`givenLocale`) create and seed languages.
- `@infrastructure/i18n` provides `refreshLocaleOverrides` and `resetServedLanguages`, which manage the served-language state.
- `@kernel/registry` (`registerModules`) and `@kernel/events` (`resetDomainEvents`) rebuild the app wiring per test, using `enabledModules` from `src/modules`.
- `@modules/notes/tests/factories` (`createNote`) and `NoteStatus` from `@types` create the published note for the notes sitemap test.

## Notes
- Expected defaults visible in the tests: `en` is the default language, and `it` is active unless a test deactivates it.
- The URL shape is `{FRONTEND}/{lang}/{page}`. Notes live at `notes/published/{id}`.
