---
source: src/infrastructure/i18n/served.ts
source_sha256: 1f949cdfef30be235132b97f625794a0bf7625b119d2e69a2af309b6362270a2
context_sha256: 4fe8e52577c3122d3221cc8a212a4e1271fa4ea0a0eda6f77e3bb7c3742476cc
generated_at: 2026-12-19T11:03:33.198079+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/i18n/served.ts

## Purpose
Holds the single, process-wide answer to "which languages does this deployment serve right now?" so negotiation, emails and stored snapshots all agree. A language is served if it is switched on (a deployed dictionary file or a registered row), and the fallback language is always served. Switched-off languages are never selected. Requests answered in the fallback language instead. The state is pushed in by the database overlay's refresh and is never read from Mongo during a request. Until the first refresh it is empty, so only the deployed files are served.

## Key elements
- `setServedLanguages(active, inactive)`: replaces the registered languages' on/off state with one refresh's result. The state object is swapped as a whole, so readers never see a half-updated answer.
- `resetServedLanguages()`: clears the registered state, so only deployed files and the fallback are served.
- `listServedLocales()`: returns the deployed files minus the switched-off ones, plus the active registered languages, plus the fallback. The fallback is placed first. `negotiator` resolves a bare `*` or a missing header to the first candidate, so this ordering makes both resolve to the fallback.
- `draftLocaleFor(tag)`: returns the registered spelling of a switched-off ("draft") language that the tag exactly names, or `undefined`. The comparison is case-blind because the tag is canonicalised, but a regional tag does not match its base language. The fallback is never a draft.
- `isServedLocale(tag)`: whether the canonicalised tag is in `listServedLocales()`.
- `hasServedDictionary(tag)`: whether the API has its own deployed dictionary file for the tag and it is not switched off. A registered language without a file is served but has no wording of its own.
- `servedLocaleFor(locale)`: the language a request, mail or snapshot runs in. It returns the canonical tag if the tag or its base language is served, and the fallback otherwise.
- `dictionaryLocaleFor(locale)`: the language the API's own wording is read in. It returns the tag if it has a served dictionary, else its base language if that has one, else the fallback.

## Relationships
- `./catalog`: supplies `getFallbackLocale` and `listSupportedLocales` (the deployed files).
- `./locale-tag`: supplies `canonicalLocale` and `baseLanguage` for tag normalisation.
- `./overrides`: the database overlay whose refresh calls `setServedLanguages` and `resetServedLanguages`.
- The module doc describes the rule as part of the "one language per request" design in `docs/understand/i18n.md`.
- The `context` and `index` modules, `src/kernel/middlewares/locale-preview.ts`, `get-locales`, `personal-data`, and the sitemap service sit in the dependency graph around this module, which makes the served list the shared source of truth for them. The file's own content does not show how each one calls it.

## Notes
- The state is a module-level variable, so it is per process and empty at startup. `resetServedLanguages()` restores that state.
- Regional tags follow their base language (`it-CH` follows `it`), but only through `servedLocaleFor` and `dictionaryLocaleFor`. `isServedLocale` and `draftLocaleFor` match the exact canonical tag.
- A switched-off language that has a deployed file loses its dictionary too, because `hasServedDictionary` excludes inactive tags.
- A tag saved earlier but since switched off resolves to the fallback in `servedLocaleFor`.
