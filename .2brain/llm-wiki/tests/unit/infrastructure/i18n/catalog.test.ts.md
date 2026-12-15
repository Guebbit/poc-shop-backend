---
source: tests/unit/infrastructure/i18n/catalog.test.ts
source_sha256: a8e0011e4faaac347acb2a0759a1dbe26f09c380ef7c3680e209e502654462d6
context_sha256: c2ead524348250a7de081cbca9ed19204f1d9de8ce02bfdfcd4e736ca3c39c47
generated_at: 2026-12-14T16:26:19.735254+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/i18n/catalog.test.ts

## Purpose
Unit tests for the i18n catalog: how locale dictionaries are discovered, merged per module, cached, and shaped for `i18next.init()`, plus how fallback candidate chains are built. It exists to pin down invariants that are easy to lose, chiefly that the supported-locale list is cached so negotiation cannot offer a language i18next has no resource for.

## Key elements
- **`locale discovery`**: checks `listSupportedLocales()` finds `en` and `it` in `shared/locales`, honours `NODE_SUPPORTED_LOCALES` (trimmed, empty entries dropped), and is cached (a later env change doesn't alter the result).
- **Dictionary reading**: `readLocaleDictionary('it')` carries the shared Italian dictionary verbatim and layers module namespaces on top (asserted with the `users` module's English and Italian dictionaries). The shared dictionaries are found regardless of `process.cwd()` (the test does `chdir('/')`).
- **`loadLocaleResources()`**: returns `{ en: { translation }, it: { translation } }` in the shape `i18next.init` expects.
- **`the merged dictionary cache`**:
  - Each read returns an equal but non-identical object, and mutating one result does not leak into the next read.
  - Re-registering directories via `registerLocaleDirectories` is picked up.
  - A mis-cased dictionary file (upper-case `EN` name) is found by its canonical tag `en`.
  - Two files naming the same language (lower-case and upper-case `en`) throw an error matching `/same language \(en\)/`.
- **`localeCandidatesFor`**: builds exact → base → fallback chains (`it-CH` → `['it-CH','it','en']`), without duplicates. Tags are canonicalised (`IT-ch` → `it-CH`), and a region-tagged fallback (`pt-BR`) isn't repeated.

## Relationships
- Imports `listSupportedLocales`, `loadLocaleResources`, `localeCandidatesFor`, `readLocaleDictionary` and `resetSupportedLocales` from `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`).
- Imports `@infrastructure/i18n/catalog` (`src/infrastructure/i18n/catalog.ts`) directly, in isolated module copies, for `registerLocaleDirectories` and `readLocaleDictionary`.
- Uses `setEnvironment` from `@tests/environment` (`tests/support/environment.ts`) to set `NODE_SUPPORTED_LOCALES` and `NODE_FALLBACK_LOCALE`.

## Notes
- Tests that register temp directories load a fresh copy of the catalog module (via Jest's isolated-module loading), since the shared instance holds the directories the app registered. They create dirs under `os.tmpdir()` and remove them in `finally`.
- The `NODE_SUPPORTED_LOCALES` test calls `resetSupportedLocales()` before and after to avoid leaking cache state.
- The caching test sets `NODE_SUPPORTED_LOCALES` to `kl` without resetting, relying on the cache to ignore it.
- `localeCandidatesFor` tests set `NODE_FALLBACK_LOCALE` to `en` in `beforeEach`.
