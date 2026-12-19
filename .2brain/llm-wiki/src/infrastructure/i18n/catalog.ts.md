---
source: src/infrastructure/i18n/catalog.ts
source_sha256: cf3d839cdaffd0034d3a7829aa9dbdba3c988a1efc04e6a2f4a1d16c91bda95a
context_sha256: de4812e3f3c4c30f79ed5cc93dcf2f1b9a816cfe68e842a9f57fcbc7c43cf01f
generated_at: 2026-12-19T11:02:41.631110+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/i18n/catalog.ts

## Purpose
This file is the file-based source of translations. It finds the dictionary files, merges them per language, and builds the `resources` object that `i18next.init()` receives at boot. The database overlay in `./overrides` layers on top of its output in one direction only. A project that moves its dictionaries edits only this file.

## Key elements
- `getDefaultLocale()` / `getFallbackLocale()`: read `NODE_DEFAULT_LOCALE` and `NODE_FALLBACK_LOCALE` from `localeConfig()` lazily, so tests can set them after import.
- `localeCandidatesFor(locale)`: returns the resolver's locale chain, most specific first. It holds the canonical tag, then the base language, then the fallback locale, deduplicated with empty tags removed.
- `listSupportedLocales()`: returns `NODE_SUPPORTED_LOCALES` when it is set. Otherwise it returns the sorted canonical tags of the files in the shared locales directory. The result is memoised.
- `resetSupportedLocales()`: clears the supported-locales cache and the dictionary cache. It exists for tests.
- `registerLocaleDirectories(directories)`: replaces the set of module directories that contribute dictionaries and clears the dictionary cache. It must run before `i18next.init()`.
- `readLocaleDictionary(tag)`: returns one language's merged dictionary. It starts from the shared file and deep-merges each registered directory's contribution on top. It caches the merged tree and returns a `structuredClone` on every call. It is also exported for `GET /locales/:locale`.
- `loadLocaleResources()`: returns `{ [locale]: { translation: dictionary } }` for every supported locale, in i18next's `Resource` shape.
- Private helpers:
  - `dictionaryFilesIn` maps canonical tag to file stem for a directory.
  - `dictionaryPathIn` resolves one language's file path.
  - `readDictionaryFile` reads one file or returns `undefined`.
  - `deepMerge` merges plain objects recursively and replaces every other value.

## Relationships
- `./config` (`localeConfig`) supplies `NODE_DEFAULT_LOCALE`, `NODE_FALLBACK_LOCALE` and `NODE_SUPPORTED_LOCALES`.
- `./locale-tag` supplies `canonicalLocale` and `baseLanguage`. They are used for file lookup and for the candidate chain.
- `@infrastructure/object-guards` supplies `isPlainObject`, which `deepMerge` uses.
- `./boot` (`bootI18n`) calls `registerLocaleDirectories` with the enabled modules' `locales` paths. Its init step reads `loadLocaleResources()`.
- `./overrides` layers database overrides on top of this output. It mutates the clone returned by `readLocaleDictionary`.
- `docs/understand/i18n.md` documents the two-tier design this file implements.
- `src/kernel/translation.ts` holds the translation port. `localeCandidatesFor` stays here deliberately because it has no state and no module to answer it.

## Notes
- Shared dictionaries live in `shared/locales`, resolved relative to `__dirname`, not `process.cwd()`.
- File names are matched by canonical tag, so a mis-cased file name such as a lowercase `pt-br` dictionary is still read as `pt-BR`. Two files that canonicalise to the same tag throw at discovery, because the winner would depend on the file system.
- Module contributions can shadow shared keys, and registration order decides collisions. The comment says nothing does this, and `tests/cross-cutting/locale-namespaces.test.ts` is named as the check that fails if one starts.
- The supported-locales list is cached because i18next reads it once at boot. A locale added after boot is not resolvable until `init()` runs again.
- `readLocaleDictionary` throws from `readFileSync` if the shared file for the locale is missing. Only module directories are optional.
- `dictionaryFilesIn` re-reads the directory listing on each call, and the merged-dictionary cache is what limits repeated disk reads.
