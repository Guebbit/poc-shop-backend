---
source: src/infrastructure/i18n/index.ts
source_sha256: 27c82949cbf63ece03763f587aa40070e7743d3367b8620459dbbd8e5c08c367
context_sha256: 846670d3b5e9dffdaf39f9b76f97094465730fe5828a715ebc3b57c065515914
generated_at: 2026-12-14T11:07:14.010882+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/i18n/index.ts

## Purpose
Request-scoped i18n barrel. Code imports `t` and related helpers from `@infrastructure/i18n` instead of `'i18next'` directly, because i18next's default export is a single global instance with one active language. This barrel keeps that global out of the request path (see `./context`).

## Key elements
All exports are re-exports. The file defines no logic of its own.

- **`./catalog`**: translations and locale lookup: `getDefaultLocale`, `getFallbackLocale`, `listSupportedLocales`, `loadLocaleResources`, `localeCandidatesFor` (the pure fallback-chain function), `readLocaleDictionary`, `resetSupportedLocales`.
- **`./boot`**: `bootI18n`, which starts up the shared i18n instance.
- **`./locale-tag`**: locale-tag helpers: `baseLanguage`, `canonicalLocale`, `canonicalLocaleSetter`, `isWellFormedLocale`.
- **`./overrides`**: the admin overlay. It covers provider registration (`registerLocaleOverrideProvider`), refresh control (`refreshLocaleOverrides`, `startLocaleOverrideRefresh`, `stopLocaleOverrideRefresh`, `getOverrideRefreshMs`), `isLocaleOverrideAvailable`, `resetLocaleOverrides`, and the types `LocaleOverlay` and `LocaleOverrideProvider`.
- **`./served`**: which languages a request may be answered in: `setServedLanguages`, `resetServedLanguages`, `isServedLocale`, `listServedLocales`, `servedLocaleFor`, `dictionaryLocaleFor`, `draftLocaleFor`, `hasServedDictionary`.
- **`./context`**: the per-request translation context: `t`, `translator`, `runWithLocale`, `runWithLocaleContext`, `createLocaleContext`, `createPreviewContext`, `getCurrentLocale`, `getLocaleContext`, and the type `LocaleContext`.

## Relationships
The neighbor list gives only dependency edges, not which exports each file uses. The one interaction this file's comments state:
- `src/infrastructure/http/middlewares/locale.ts` (`attachLocale`) does `Accept-Language` matching on its own. This directory does not parse that header.

## Notes
- Import everything from `@infrastructure/i18n`, except the config slice, which is imported per file rather than re-exported here.
- A re-export that nothing imports should be removed. The file's own comment says it is not a module barrel.
- The translation port, meaning a module's published vocabulary, is deliberately not owned by this directory.
- Background reading: `docs/understand/i18n.md#why-t-is-not-imported-from-i18next`.
