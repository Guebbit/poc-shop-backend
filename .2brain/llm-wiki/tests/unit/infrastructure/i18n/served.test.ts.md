---
source: tests/unit/infrastructure/i18n/served.test.ts
source_sha256: a6e5623ef949027f2f2a0b5a88ad313b8b12404a2c590721c9742671b1988501
context_sha256: 55b118bab6abd2605d15601ac25e7614daf55ee80562f71a93ca3a69a258b340
generated_at: 2026-12-14T16:27:04.785071+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/i18n/served.test.ts

## Purpose
Unit tests for the "served languages" logic in `src/infrastructure/i18n/served.ts` and how it changes the locale context in `./context`. The governing rule is that FE files, BE files and DB records agree on one language per request, and a switched-off language is never that one. A registered language with no deployed file is still served, but API messages fall back to the default language key by key.

## Key elements
- `languagesOf(activeTags, inactiveTags)`: helper that builds a `LocaleOverlay` with empty `overrides` and only the on/off language state.
- `describe('the served languages')`: covers these areas:
  - `listServedLocales`: fallback first, adds registered languages that are on, drops deployed languages that are off, never drops the fallback, no duplicates.
  - Case-insensitive tag matching (`pt-br` vs `pt-BR`, `IT-ch` resolving to `it-CH`, `dictionaryLocaleFor('it-ch')` giving `it`).
  - `refreshLocaleOverrides`: a single refresh updates both copy and languages. The last good list is kept when the provider rejects.
  - `hasServedDictionary`: true only for a deployed file that is on.
  - `createLocaleContext`, `runWithLocale` and `t`: locale and wording resolution (own file, fallback wording, regional tag following its served base language, switched-off or unregistered languages folding to the fallback).
  - `translator`: wording emails for recipients outside a request. It falls back without making i18next log a warning for a language it was never given.
- `describe('draft languages')`:
  - `draftLocaleFor`: names a registered, switched-off language (case-insensitive). It does not name an active language, an unknown tag, a regional tag of a draft, an empty tag, or the fallback.
  - `createPreviewContext`: keeps the draft tag with `preview: true`, while API wording falls back.

## Relationships
- Imports everything from `@infrastructure/i18n` (the `index.ts` barrel), which exposes `served.ts` (`setServedLanguages`, `listServedLocales`, `isServedLocale`, `servedLocaleFor`, `hasServedDictionary`, `dictionaryLocaleFor`, `draftLocaleFor`, `resetServedLanguages`), `context.ts` (`createLocaleContext`, `createPreviewContext`, `runWithLocale`, `t`, `translator`), `catalog.ts` (`loadLocaleResources`, `listSupportedLocales`, `getFallbackLocale`) and `overrides.ts` (`registerLocaleOverrideProvider`, `refreshLocaleOverrides`, `resetLocaleOverrides`, `LocaleOverlay`).

## Notes
- `i18next` is initialised in each `beforeEach`, as in `overrides.test.ts`, because the resources are global and a leaked bundle would make tests depend on order.
- Cleanup differs between the two top-level blocks. The first clears the override provider and calls `resetLocaleOverrides`. The draft block calls `resetServedLanguages`.
- Expected strings come from the `en` and `it` locale JSON files under `shared/locales`, which the test imports directly. The tests assume the repo ships `en` (fallback) and `it` files and no `es` or `de` file. `es`, `pt-BR`, `de` and `fr` serve as registered-only languages.
- A failed refresh is deliberately stale rather than flapping: a Mongo outage must not switch a language off for visitors.
