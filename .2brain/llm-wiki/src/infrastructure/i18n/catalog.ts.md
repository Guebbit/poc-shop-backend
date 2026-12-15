---
source: src/infrastructure/i18n/catalog.ts
generated_at: 2026-12-14T11:06:45.552006+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/i18n/catalog.ts

## Purpose
Defines where translations come from: it discovers dictionary files, merges them per module, and produces the `resources` object handed to i18next at boot. It handles files only. The database overlay in `./overrides` layers on top of this output, and nothing flows back the other way. A project that moves its dictionaries edits only this file.

## Key elements
- `getDefaultLocale()` / `getFallbackLocale()`: read `NODE_DEFAULT_LOCALE` and `NODE_FALLBACK_LOCALE` lazily from `localeConfig()`, so tests can set them after import.
- `localeCandidatesFor(locale)`: returns the lookup chain, most specific first: canonical tag, base language, fallback locale. It is deduplicated and drops empty tags. It is pure and has no registration or state.
- `listSupportedLocales()`: returns `NODE_SUPPORTED_LOCALES` if set, otherwise the sorted tags of the files in the shared locales directory. The result is memoised.
- `resetSupportedLocales()`: clears the supported-locales cache and the dictionary cache. It is meant for tests.
- `registerLocaleDirectories(directories)`: replaces the set of module directories that contribute dictionaries and clears the dictionary cache. It must run before the i18next init.
- `readLocaleDictionary(tag)`: returns one language's merged dictionary. It reads the shared file first, then deep-merges each registered directory's file in registration order. The merged result is cached, and each caller gets a `structuredClone`, so callers can mutate it safely. It is also exported for `GET /locales/:locale`.
- `loadLocaleResources()`: returns `{ [locale]: { translation: dictionary } }` for every supported locale, in i18next's `Resource` shape.
- Private helpers:
  - `dictionaryFilesIn` maps canonical tag to file stem, so a mis-cased file name such as `pt-br.json` is found as `pt-BR`. It throws if two files canonicalise to the same tag.
  - `dictionaryPathIn` returns the path of one language's file in a directory.
  - `readDictionaryFile` reads and parses that file.
  - `deepMerge` recurses only into plain objects. Strings, arrays and mismatched types are leaves, and the source replaces them.

## Relationships
- `./locale-tag`: supplies `canonicalLocale` and `baseLanguage`, used for file lookup and the candidate chain.
- `./config`: `localeConfig()` supplies the default, fallback and supported-locale settings.
- `src/infrastructure/object-guards.ts`: `isPlainObject` drives the deep merge.
- `./boot` (`bootI18n`): per the code comments, it calls `registerLocaleDirectories` with the enabled modules' `locales` paths. The i18next init then reads `loadLocaleResources()`.
- `./overrides`: layers the database overlay on top of `readLocaleDictionary` output. The comments say it mutates the returned copy.
- `src/kernel/translation.ts`: the comments explain why `localeCandidatesFor` lives here and not with that file's port.
- The `GET /locales/:locale` endpoint reads `readLocaleDictionary`.

## Notes
- The shared directory is `shared/locales`, three levels above this file. It is resolved from `__dirname`, not `process.cwd()`, so it is the same for the entry point, Jest workers and migrations.
- Module directories are passed in at boot, not imported, because `infrastructure` sits below the modules.
- A module can shadow a shared key because registration order decides collisions. Nothing is meant to collide, and `tests/cross-cutting/locale-namespaces.test.ts` fails if one does.
- The supported-locales list is read once because i18next is initialised once. A locale added after boot is not resolvable until init runs again.
- `readLocaleDictionary` reads the shared file synchronously and does not check that it exists. A locale with no shared file will throw from `readFileSync`.
- The dictionary cache is only cleared by `registerLocaleDirectories` and `resetSupportedLocales`.
