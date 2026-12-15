---
source: src/modules/products/services/translated-write.ts
source_sha256: f51dca489f3049a71c61a485958fa14a748655bfaa48b7c553ed2a415f7e430f
context_sha256: 82e31d7349905f61d2c469485f3a0b2425213c285f399aed3a336b47b3e983ba
generated_at: 2026-12-14T13:54:32.561431+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/products/services/translated-write.ts

## Purpose
Implements the product module's multilingual write doors. `create` and `updateById` write a product and its translation rows in a single transaction. The product's own `title`/`description` are the default language. The translation rows hold the other languages. Each row is stamped with the digest of the text the save left on the product.

## Key elements
- **`create(data, context, imageExtras?)`**:
  - Splits `translations` out of the validated body.
  - Plans the translations with `planTranslations('product', …)`. A rejected plan returns early, before any transaction opens.
  - In one `withTransaction`, calls `insertProduct`, then `writeTranslations`.
  - After commit, calls `finishCreate` and returns `generateSuccess(..., 201)`.
- **`updateById(id, data, context, imageExtras?)`**:
  - Plans translations only if `translations` is present.
  - In one transaction, runs `updateByIdInTransaction` with `touch: plan !== undefined`. It writes translations only if the outcome contains `updated`.
  - Returns `finishUpdateById(...)` on success. Otherwise it returns the non-updated outcome as is, for example the 404.
- **`clearOmittedLocales(id, changes)`**:
  - Prepares a PUT change-set so it replaces the whole set of translations, per RFC 9110 §9.3.4.
  - Reads the stored locales with `readAllTranslations`.
  - Sets every stored locale the body omits to `null`, which deletes it.
  - For a locale the body states, fills an omitted `description` with `null` via `fillOmittedWithNull` (`TRANSLATED_FIELDS = ['description']`).
- **`toUpsertTranslationsRequest`** (private): converts the module's flat `{ title, description? } | null` per locale into the kernel's `TranslationBatch` (`{ fields }` per locale). It leaves `origin` to the port default, which is `human`.
- **`prefixTranslationErrors`** (private): rewrites rejection error `details.field` pointers by prefixing `translations.`. For example, `it.title` becomes `translations.it.title`.

## Relationships
- **`@kernel/translation`** (`src/kernel/translation.ts`): supplies `planTranslations`, `isTranslationPlan`, `writeTranslations`, `readAllTranslations` and the `TranslationBatch` type. The file is a thin adapter over this generic port.
- **`./crud`** (`src/modules/products/services/crud.ts`): supplies `insertProduct`, `updateByIdInTransaction`, `finishCreate` and `finishUpdateById`. The transactional steps and post-commit side effects live there. These are the audit entry, the outbox relay wake-up, and the image delete and enqueue.
- **`../model`** (`src/modules/products/model.ts`): supplies `zodProductCreateSchema`, `zodProductUpdateSchema` and the `ProductDocument` type.
- **`@infrastructure/runtime/database`** (`src/infrastructure/runtime/database.ts`): supplies `withTransaction`.
- **`@infrastructure/http/response`** (`src/infrastructure/http/response.ts`): supplies `generateSuccess`, `ResponseSuccess` and `ResponseReject`.
- **`@infrastructure/object-guards`** (`src/infrastructure/object-guards.ts`): supplies `fillOmittedWithNull`.
- **`@types`** (`src/types/index.ts`): supplies `CallerContext`, `ProductTranslationFieldsPatch` and `ServerImageFields`.

## Notes
- Validation happens before the transaction. `data` is already validated by the zod schemas, and translation plan errors return before any write.
- `imageExtras` is server-derived and not part of the contract body. It is merged in only after validation.
- On create, a `null` `imageUrl` in `imageExtras` is converted to `undefined`. The schema default applies only to `undefined`.
- The default language cannot be a translation key. `planTranslations` refuses it. Because of this, `clearOmittedLocales` never deletes it.
- A PUT goes through `updateById` too. `clearOmittedLocales` converts omitted locales to `null` first, so the same path serves PUT and PATCH.
- Translation writes use `context.caller.id ?? undefined`.
