---
source: src/modules/locales/services/translations.ts
source_sha256: 62ab2ea307a71c0b2d713cbd1fef105ba53bb95293b7347935332eed7d766d40
context_sha256: c93a0753ebcbfa4edc3d08e612705e79e69c9257a2b796446348903cde68ecd3
generated_at: 2026-12-14T12:54:16.896668+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/services/translations.ts

## Purpose
The translator's door for the locales module. It reads every locale an entity has and applies PUT or PATCH writes to translations. It is generic over whatever the `translatables` registry declares. It never writes the entity's own collection, except to stamp it edited. The entity's own text is the default language, so only the other languages are stored as rows here.

## Key elements
- `EntityTranslationsResult`: the GET/PUT/PATCH admin response shape. It holds `entityType`, `entityId`, `source` (the entity's default-language text), `translations` (already wire-shaped, so controllers don't call `.toJSON()`), and `fields` (the field names the registry declares).
- `entityNotFoundError(entityType, entityId)`: exported. Builds the 404 error item (`LOCALE_ENTITY_NOT_FOUND`). Controllers use the same item for a malformed id.
- `planSlot` (internal): validates one locale slot and returns a `PlannedWrite` or a `ResponseReject`. It applies these checks:
  - It refuses the default (fallback) language, `null` included.
  - `null` becomes a `delete`.
  - It rejects an empty `fields` object, a field name not in `fieldRules`, and a locale that isn't in the `locales` collection.
  - It runs `target.fieldRules.safeParse`, so values get the entity's own rules and trimming. It then calls `stripUndefined`.
  - It defaults `origin` to `'human'`.
  - Failures are 422 `fieldError`s.
- `planTranslationWrites` (internal): validates a whole batch before anything is written, with no entity id involved. It canonicalizes locale keys and resolves the target through `translatableTarget`. It returns `{ target, planned }` or the first rejection. An unknown entity type gives 404 `LOCALE_ENTITY_TYPE_UNKNOWN`.
- `writePlannedTranslations` (internal): applies an already-validated plan. It does not touch the cache tag or the audit trail, because callers with their own document to write own those.
  - It reads the entity's source through `target.sourceOf` and derives a digest with `deriveSourceDigest`.
  - Deletes go through `translationRepository.removeEntityLocale`.
  - Upserts first look up the stored row with `findEntityLocale`. A row whose text changes, or a new row, is stamped with the current source digest. A row re-sent unchanged keeps its stored digest.
  - It accepts an optional `ClientSession` to join a caller's transaction.
- Helpers: `declaredFields`, `entityTypeUnknown`, `entityNotFound`, `slotRejection`, `isRejection`, `withCanonicalKeys` (uses `canonicalLocale`, so `pt-br` matches `pt-BR`).
- The file also imports `updateEntityTranslations`, which the code refers to as "the generic door's own caller". It owns the cache-tag and audit pair itself. That part of the file isn't shown here.

## Relationships
- `../repository` provides `localeRepository` (`findByTag`), `translationRepository` and `deriveSourceDigest`. `./translatables` provides `translatableTarget`.
- `src/kernel/registry.ts` provides the `TranslatableTarget` type. It carries `fieldRules` (a zod schema) and `sourceOf`.
- `src/kernel/translation.ts` provides the `TranslationBatch`, `TranslationWritePlan` and `TranslationWriteSlot` types.
- `src/infrastructure/i18n` provides `t`, `canonicalLocale` and `getFallbackLocale`.
- `src/infrastructure/http/response.ts` provides `generateReject`, `generateSuccess` and `fieldError`, plus the response types.
- `src/infrastructure/object-guards.ts` provides `stripUndefined` and `fillOmittedWithNull`.
- `src/infrastructure/runtime/database.ts` provides `withTransaction`.
- `src/infrastructure/adapters/cache.ts` provides `invalidateCacheTagsLogged`.
- `src/infrastructure/persistence/versioning.ts` provides `carryVersion` and `rearmPrecondition`.
- `src/infrastructure/observability/audit.ts` provides `recordAudit`, and `src/modules/locales/audit.ts` provides `localeAuditActions`. Both are imported for audit recording.

## Notes
- The whole batch is validated before anything is written, so a rejected slot leaves no partial edit.
- Inactive languages are deliberately writable, because that is where a translation is drafted. The read paths drop their rows until the language goes live.
- `writePlannedTranslations` never validates. Calling it without `planTranslationWrites` first can corrupt data.
- Per the comments, callers with their own document (such as the product service's create and update paths) use the validate and write halves directly. They own the cache tag and audit trail themselves. A caller that writes its own document in the same transaction should write it first, so the digest reflects the text the translator saw saved.
