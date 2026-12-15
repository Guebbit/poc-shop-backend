---
source: tests/cross-cutting/locale-parity.test.ts
source_sha256: f59cec456a7e1b5bf5d57b4cefe3b20603e8e76b19bcfb6e4616a0f475eae1ca
context_sha256: 69b6d78e65624b5c2d542bc8c861ae955e28064814a96c54dba2217a1bcf252e
generated_at: 2026-12-14T15:25:53.768461+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/locale-parity.test.ts

## Purpose
A cross-cutting test asserting that every supported language declares exactly the same translation keys, across the shared dictionary and all module dictionaries merged together. It exists because each locale file is valid JSON on its own. A key missing in one language would otherwise reach a user as the raw key, in the wrong language.

## Key elements
- `flattenKeys(dictionary, prefix)`: recursively flattens a nested dictionary into sorted, dot-joined leaf keys.
- `supported`: the result of `listSupportedLocales()`.
- `[reference, ...others]`: the first supported locale (falling back to `'en'`) is the reference. The rest are compared to it, because parity is symmetric and pairwise comparison would report one defect many times.
- `referenceKeys`: flattened keys of the reference locale's merged dictionary, from `readLocaleDictionary(reference)`.
- Test suite `locale files`:
  - Canary: `supported.length > 1`, so the parity cases are not vacuous.
  - `it.each(others)`: each other locale's flattened keys must `toEqual` `referenceKeys`.
  - Canary: `referenceKeys.length > 20`, which shows the module merge actually ran and not just the shared dictionary.

## Relationships
- Imports `listSupportedLocales` and `readLocaleDictionary` from `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`). `catalog.ts` is a neighbor in the same i18n infrastructure area. The test doesn't import it directly.
- The second canary refers to `registerLocaleDirectories`. If it were never called, only the shared half would be loaded.

## Notes
- Locales are discovered dynamically, not hard-coded as `en`/`it`. A new language is covered automatically, a removed one stops being asserted, and `NODE_SUPPORTED_LOCALES` narrowing the set is respected.
- The test covers only the static files deployed with this repo (Tier 1). It deliberately does not cover the database-backed rows served by `src/modules/locales`. Their completeness is reported by `entryCount` in `GET /locales`.
- Per-module message copy is checked in each module's own `validation-messages` spec. This file is domain-agnostic.
