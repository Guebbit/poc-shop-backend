---
source: tests/unit/infrastructure/i18n/locale-tag.test.ts
source_sha256: 381fe0287a497c42e3bc3c3eb11dab2e06a6ace18ba4d0bda480471c2fd58ea6
context_sha256: 35054a78960f9666cae09c38b93fb6116f4151a83285aa5f4cf5d630122ea4f7
generated_at: 2026-12-14T16:26:35.865009+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/i18n/locale-tag.test.ts

## Purpose
Unit tests for the language-tag helpers in `src/infrastructure/i18n/locale-tag.ts`. They pin down one definition of "the same tag": case-insensitive to compare, canonical to store, and never throwing on a tag that can't be parsed.

## Key elements
- **`canonicalLocale` tests**
  - Well-formed tags are normalised to canonical casing: `pt-br` and `PT-BR` give `pt-BR`, `zh-hant-tw` gives `zh-Hant-TW`, `EN` gives `en`.
  - The legacy code `iw` becomes `he`.
  - Malformed input (`en-a`, `en_US`, `''`, `e`) is returned exactly as written and never throws.
- **`isWellFormedLocale` tests**
  - Accepts `en`, `PT-br`, `fil` and `zh-Hant-TW`.
  - Rejects `en-a`, `en_US`, `''` and `x`.
- **`baseLanguage` tests**
  - Returns the lowercased primary subtag: `pt-BR` and `PT-br` give `pt`, `fil` gives `fil`, and `iw` gives `he`.
  - For an unparseable tag such as `EN-a`, it falls back to the text before the first hyphen, lowercased (`en`).
- **`canonicalLocaleSetter` tests**
  - Trims whitespace and canonicalises a string: `'  pt-br '` gives `pt-BR`.
  - Passes non-strings through unchanged (`42`, `undefined`), leaving rejection to the schema.

## Relationships
- Imports `baseLanguage`, `canonicalLocale`, `canonicalLocaleSetter` and `isWellFormedLocale` through the `@infrastructure/i18n` alias, which resolves to `src/infrastructure/i18n/index.ts`.
- The implementations live in `src/infrastructure/i18n/locale-tag.ts`, the module under test. The tests only reach it via the index's re-exports.

## Notes
- The tests use `it.each` tables, so adding a case means adding a row.
- `canonicalLocaleSetter` is described as a setter whose non-string handling defers to a schema. The test doesn't show which schema.
