---
source: src/infrastructure/i18n/locale-tag.ts
generated_at: 2026-12-19T11:03:09.017571+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/i18n/locale-tag.ts

## Purpose
Single definition of "the same language tag" for the API. BCP 47 compares tags case-insensitively, and the canonical spelling (`pt-BR`, `zh-Hant-TW`) is what the API stores, returns, and uses to name dictionary files. It is pure `Intl` with no imports, because `src/infrastructure/config/fields.ts` also reads it and that file sits near jest's global-setup import chain.

## Key elements
- `parseCanonical` (internal): wraps `Intl.getCanonicalLocales(tag).at(0)`. It returns the canonical tag, or `undefined` if `Intl` throws a `RangeError` (malformed, e.g. `en-a`, `en_US`) or returns an empty list (empty input). The `try/catch` is the one place the throw is contained, with an eslint disable for `no-restricted-syntax`.
- `isWellFormedLocale(tag)`: returns `true` if the tag parses, in any casing. The 422 on a written tag is built on it.
- `canonicalLocale(tag)`: returns the canonical spelling (`pt-br` → `pt-BR`, `iw` → `he`). It never throws. An unparseable tag comes back unchanged, so validation can refuse it later.
- `baseLanguage(tag)`: returns the lower-case primary language subtag (`pt-BR` → `pt`, `fil` → `fil`). For an unparseable tag it returns the text before the first hyphen, lower-cased.
- `canonicalLocaleSetter(value)`: a Mongoose `set:` function for columns that store a tag. It trims and canonicalises strings and returns anything else untouched, so Mongoose's own cast reports it. It never throws.

## Relationships
- `src/infrastructure/config/fields.ts` imports it, which is why the file must stay dependency-free.
- `src/modules/locales/model.ts`, `src/modules/users/model.ts` and `src/modules/orders/model.ts` are the likely consumers of `canonicalLocaleSetter` for tag columns. The file only documents it as a Mongoose setter.
- `docs/understand/i18n.md#language-tags` is the linked reference.
- `tests/unit/infrastructure/i18n/locale-tag.test.ts` is the unit test.
- The other i18n and locales neighbors (`catalog.ts`, `index.ts`, `served.ts`, the locales controller, repository, routes and services, and `src/infrastructure/http/schemas.ts`) sit in the same dependency graph. This file imports nothing, and nothing in its content shows how each of them uses it.

## Notes
- Invalid input never throws from any export except through `Intl.Locale` on already-canonicalised tags. The design is that malformed tags pass through the setters and are rejected at validation, with `isWellFormedLocale` as the check.
- Canonicalisation also rewrites deprecated subtags (`iw` → `he`), not just casing.
- `canonicalLocale` does not trim. Only `canonicalLocaleSetter` does.
