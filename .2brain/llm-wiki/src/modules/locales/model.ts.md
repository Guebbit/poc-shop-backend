---
source: src/modules/locales/model.ts
source_sha256: a1e5e7c19b3f7fff1b90451e0f73db988cfaf87b187a436efc714163b95ef85a
context_sha256: c5ed4c2091d4da53e23e98d5e914016ead9bf0d6f640599cd585798a43dc8930
generated_at: 2026-12-14T12:52:28.760201+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/model.ts

## Purpose
Defines the Mongoose schemas, document/model types, and small normalization helpers for the three collections behind the OVERRIDE tier of translations: languages, locale entries (individual translated strings), and per-entity translations. The module doc states that nothing here is awaited on the request path. `t()` reads these rows only through an overlay that `@infrastructure/i18n` rebuilds at boot, on a timer, and after a write. If Mongo is down, the overlay goes stale, but requests still resolve their own copy.

## Key elements
- `ORIGINS_MATCH_CONTRACT`: a compile-time check (`SameMembers`) that the kernel's `TranslationOrigin` and the contract's `TranslationOrigin` enum list the same members.
- `localeDisplayName`: `trimmedInto(CreateLocaleBody.shape.name)`. It trims before applying the contract's bounds, so a blank name fails validation with a field-named error. It is shared by `post-locale.ts` and `update-locale.ts`.
- `normalizeTag(tag)`: trims the tag and canonicalizes it (`pt-br` → `pt-BR`). It never throws, and an unparseable tag comes back trimmed so validation can refuse it.
- `deriveBaseLanguage(tag)`: returns the lower-case primary subtag of the normalized tag. It is called directly by seeds, which bypass Mongoose setters.
- `LocaleDocument`, `LocaleEntryDocument`, `TranslationDocument`: document interfaces built from the generated contract types (`Language`, `LocaleEntry`, `Translation`). `LocaleDocument` omits `apps`, `source`, and `entryCount`, which the manifest derives. `TranslationDocument` omits `outdated`.
- `LocaleModel`, `LocaleEntryModel`, `TranslationModel`: the matching `Model<...>` types.
- `localeSchema`: the languages collection, with fields `tag`, `baseLanguage`, `name`, `nativeName`, `direction`, `active`, and `revision`. It has timestamps and the `revisionPlugin`. It also has a `pre('validate')` hook that derives `baseLanguage` from `tag`, and a unique index named `locales_tag` on `tag`.
- `localeEntrySchema`: one row per (language, app, key), with `locale`, `app`, `key`, and `value`, where `value` defaults to `''`. It has a unique compound index `localeEntries_locale_app_key` on `{ locale, app, key }`.
- `translationSchema`: one entity's translated fields in one locale. Its fields are `entityType`, `entityId`, `locale`, `fields` (`Mixed`), `sourceDigest`, `origin` (defaults to `human`), and `translatedBy`. The file shows a uniqueness index on (entityType, entityId, locale), but the shown content cuts off mid-comment, so the rest of the file is not documented here.

## Relationships
- `@infrastructure/i18n` (`src/infrastructure/i18n/index.ts`, `locale-tag.ts`) supplies `canonicalLocale`, `canonicalLocaleSetter`, and `baseLanguage`. `canonicalLocaleSetter` is the setter on every `locale`/`tag` field. The same module rebuilds the overlay from these collections.
- `src/infrastructure/http/schemas.ts` supplies `trimmedInto`, used for `localeDisplayName`.
- `src/infrastructure/persistence/revision-plugin.ts` supplies `revisionPlugin`, applied to `localeSchema` for the `ETag`/`If-Match` edit counter.
- `src/infrastructure/persistence/serialize.ts` supplies `applySerialization`, which is imported here.
- `src/kernel/translation.ts` supplies the kernel `TranslationOrigin`, checked against the contract enum by `ORIGINS_MATCH_CONTRACT`.
- `src/modules/locales/repository.ts` owns the revision bump (`bumpRevision`), the cascade delete of a language's entries, and `deriveSourceDigest`. The schema comments point to it for all three.
- Other neighbors (`src/modules/locales/factories.ts`, `presenters.ts`, `services/*`, `index.ts`, `src/modules/locales/tests/factories.ts`) are in the same module's dependency graph. They presumably consume these schemas, types, and helpers, but the visible code does not show how.

## Notes
- The `revision` field (dictionary write counter, bumped by `$inc` in the repository) is separate from the `revisionPlugin` counter used for `ETag`/`If-Match`. The `revision` field has no `min: 0` because `$inc` bypasses Mongoose validation, and the field only ever increases.
- Tags are canonicalized on write because BCP 47 is case-insensitive and Mongo is not. The unique indexes compare bytes, so `pt-BR` and `pt-br` would otherwise be two rows.
- `locale` on entries and translations is a string tag, not an ObjectId reference. Referential integrity comes from cascade deletion in the repository.
- `app` is a plain lower-cased string, not an enum. The service refuses unknown apps with 422 before a row is written.
- `translationSchema.fields` is `Mixed`. The service validates its keys against the `translatables` registry before a write, not the schema.
- `active: false` makes a language invisible to every public route, so it is absent from the manifest and returns 404 on the dictionary.
- Index names are set explicitly so a refactor cannot leave the old index in place alongside a second copy.
