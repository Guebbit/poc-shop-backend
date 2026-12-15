---
source: src/infrastructure/i18n/catalog.ts
generated_at: 2026-12-15T06:05:19.222514+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/i18n/catalog.ts

## Purpose
Defines where translations come from: it finds the dictionary JSON files, merges the shared dictionary with each module's contribution, and builds the `resources` object that `i18next.init()` receives at boot. It covers files only. The database overlay in `./overrides` layers on top of this output and never feeds back into it. A project that moves its dictionaries should only need to edit this file.

## Key elements
- `getDefaultLocale()` / `getFallbackLocale()`: lazily read `NODE_DEFAULT_LOCALE` and `NODE_FALLBACK_LOCALE` from `localeConfig()`. Tests can therefore set them after import.
- `localeCandidatesFor(locale)`: returns the deduplicated chain of exact canonical tag, base language, then fallback locale, with empty tags dropped. It is pure locale-chain logic with no state.
- `listSupportedLocales()`: returns `NODE_SUPPORTED_LOCALES` if set. Otherwise it returns the sorted canonical tags of the `.json` files in the shared locales directory. The result is memoised.
- `resetSupportedLocales()`: clears the supported-locales cache and the dictionary cache. It is meant for tests.
- `registerLocaleDirectories(directories)`: replaces the set of module directories that contribute dictionaries, and clears the dictionary cache. It must run before `i18next.init()`.
- `readLocaleDictionary(tag)`: returns the merged dictionary for one language. It reads the shared file, then deep-merges each registered directory's file in registration order. It caches the merged result and returns a `structuredClone` on every call. It is exported so `GET /locales/:locale` sees the merged result.
- `loadLocaleResources()`: maps every supported locale to `{ translation: readLocaleDictionary(locale) }`, in i18next `Resource` shape.
- Private helpers:
  - `dictionaryFilesIn` and `dictionaryPathIn` find files by canonical tag.
  - `readDictionaryFile` reads and parses one directory's file for a locale.
  - `deepMerge` recurses into plain objects and replaces any other value.
  - `LOCALES_DIRECTORY` is `shared/locales`, resolved from `__dirname` (`../../../shared/locales`).

## Relationships
- Uses `./config` (`localeConfig`) for the default, fallback and supported-locale settings.
- Uses `./locale-tag` (`canonicalLocale`, `baseLanguage`) to normalise tags.
- Uses `@infrastructure/object-guards` (`isPlainObject`) in `deepMerge`.
- The comments say `bootI18n` calls `registerLocaleDirectories` with the enabled modules' `locales` paths. That is why infrastructure never imports modules. `./boot` is the likely consumer of `loadLocaleResources`.
- The `./overrides` database layer sits on top of this output and mutates the clones that `readLocaleDictionary` returns.
- `src/kernel/translation.ts` holds the port. `localeCandidatesFor` deliberately stays here instead.

## Notes
- File names are matched by canonical tag, so a mis-cased file name such as `pt-br.json` is read as `pt-BR`. Two files that canonicalise to the same tag make `dictionaryFilesIn` throw, which refuses boot.
- Module dictionaries can technically shadow shared keys, and registration order decides who wins a collision. Nothing is supposed to collide, and a cross-cutting test (per the source comments) fails if one starts.
- `listSupportedLocales()` is cached because i18next reads it once at boot. A locale added after boot is not resolvable until `init()` runs again.
- `readLocaleDictionary` reads the shared file directly with `readFileSync`, so it throws if that locale has no shared file. Module files are optional.
- Dictionaries are cached for the process lifetime because the files ship with the build. The cache clears only on `registerLocaleDirectories` or `resetSupportedLocales`.
