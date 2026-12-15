---
source: src/infrastructure/i18n/served.ts
source_sha256: 1f949cdfef30be235132b97f625794a0bf7625b119d2e69a2af309b6362270a2
context_sha256: 7188da257fb0694d035ae40385d31b679c1105fb6afcdb26d6e8e32bf373b1ee
generated_at: 2026-12-14T11:07:37.817103+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/i18n/served.ts

## Purpose
Single source of truth for which languages this deployment currently serves. A language is served if it has a deployed dictionary file (and isn't switched off) or is a registered, switched-on row. The fallback language is always served. Requests, emails and stored snapshots all use this list, so a switched-off language is answered in the fallback instead. State is held in memory and filled by the database overlay's refresh, so requests never read Mongo. Before the first refresh the state is empty, which serves exactly the deployed files.

## Key elements
- `setServedLanguages(active, inactive)`: replaces the module state wholesale with one refresh's result.
- `resetServedLanguages()`: clears the state, so only deployed files and the fallback are served.
- `listServedLocales()`: deployed files minus switched-off tags, plus switched-on registered tags, plus the fallback. The fallback comes first, because `negotiator` answers `*` or a missing header with the first candidate.
- `isServedLocale(tag)`: whether the canonicalised tag is in `listServedLocales()`.
- `draftLocaleFor(tag)`: returns the registered spelling of a switched-off language that matches the canonicalised tag exactly (a regional tag does not match its base). It never returns the fallback, and returns `undefined` if the tag is not a draft.
- `hasServedDictionary(tag)`: true if a deployed dictionary file exists for the tag and it isn't switched off. A registered language without a file has no wording of its own.
- `servedLocaleFor(locale)`: returns the canonical tag if it, or its base language, is served. Otherwise it returns the fallback. For example, `it-CH` follows `it`.
- `dictionaryLocaleFor(locale)`: picks the language the API's own wording is read in: the tag if it has a served dictionary, else its base language, else the fallback.

## Relationships
- Uses `./catalog` (`getFallbackLocale`, `listSupportedLocales`) for the fallback and the deployed dictionary files.
- Uses `./locale-tag` (`canonicalLocale`, `baseLanguage`) for tag normalisation.
- `./overrides` is the refresh that feeds `setServedLanguages` and `resetServedLanguages`, as described in the module doc.
- The other listed neighbours (HTTP locale middleware, locale preview, locales controller, notes personal-data service, sitemap service and the tests) sit around it in the dependency graph. They are presumably consumers of the served-language answers, but the file itself doesn't show this.

## Notes
- The state object is replaced as a whole, so readers never see a half-applied refresh.
- Switching a language off also affects tags that were saved earlier: `servedLocaleFor` falls back to the fallback language when the saved tag is no longer served.
- Comparisons use canonical form, so `pt-br` and `pt-BR` are the same answer.
- The fallback language can be neither switched off nor deleted.
- `servedLocaleFor` and `dictionaryLocaleFor` differ. The first decides the language of the answer and accepts registered languages without a file. The second decides where wording is read from and requires a deployed file.
