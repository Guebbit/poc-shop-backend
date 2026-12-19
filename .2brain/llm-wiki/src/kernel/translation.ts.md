---
source: src/kernel/translation.ts
source_sha256: 557e34216ef4b4a45c966299fe1fa288612b52a6df61c29e717777f51ef83f53
context_sha256: f11125e3dfa4d042e97278445acdd853485b11f21dde385ec67f8b6aec14fcc8
generated_at: 2026-12-19T11:09:23.484355+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/translation.ts

## Purpose
Defines the kernel's translation port. It is the hook a read path uses to resolve user-authored content (a note's title, a page's description) into the caller's language. It also lets an owner's hard delete or erasure remove that entity's translation rows. The translation module registers an implementation at startup, the same way a sign-in module registers `AuthResolver` in `src/kernel/authentication.ts`. Decorators over `createRepository` can therefore depend on the port without importing `src/modules/*` and creating a cycle.

## Key elements
- **Types:**
  - `TranslatedFields` is a field-name to string map. An absent key means untranslated.
  - `TranslationFieldChanges` is an RFC 7396-style write: a string sets the field, `null` clears it, and an absent key leaves it alone.
  - `TranslationOrigin` is `'machine' | 'human'`.
  - `TranslationBatch` maps locale tag to `{ fields, origin? }` (upsert) or `null` (delete).
  - `TranslationWriteSlot` is one planned upsert or delete for a locale.
  - `TranslationWritePlan` is `{ planned: TranslationWriteSlot[] }`.
- **`TranslationPort`:** the interface the translation module implements.
  - `resolve` fetches a batch of entities' fields in one locale-aware query, merged in candidate order.
  - `removeAll` deletes every locale's rows for the given entities and accepts an optional `ClientSession`.
  - `search` returns entity ids whose translated fields match an already regex-escaped pattern.
  - `canPreviewDrafts` says whether a caller may read draft-language text.
  - `plan` validates a batch without writing and without needing an entity id.
  - `write` applies an already-validated plan. It does no validation, and it handles neither cache tags nor audit.
  - `readAll` returns every locale's row for one entity.
  - `readServed` is `readAll` limited to served languages (switched on, plus the fallback).
- **`registerTranslationPort(port?)`:** sets or clears the module-level port, replacing any previous one.
- **`resolveTranslations`:** returns an empty map when no port is registered or the id list is empty.
- **`removeTranslations`:** returns `0` when there is no port or the id list is empty.
- **`searchTranslatedEntityIds`:** returns `[]` when no port is registered.
- **`previewDraftTag()`:** returns the ambient locale only when the request context is marked as a preview, otherwise `undefined`.
- **`canPreviewDraftLanguages(caller)`:** returns `false` when no port is registered.
- **`isTranslationAvailable()`:** returns whether a port is registered.
- **`planTranslations`:** the validate half of a write. The visible part of the file says it falls back to the default language when no port is registered. The rest of the file is not shown here.

## Relationships
- **`@infrastructure/i18n`** (`src/infrastructure/i18n/index.ts`, with `context.ts` and `catalog.ts` behind it): supplies `t`, `getCurrentLocale`, `getFallbackLocale`, `getLocaleContext` and `localeCandidatesFor`. `previewDraftTag` reads the locale context. `localeCandidatesFor` stays in i18n because it is pure locale-chain logic with no port.
- **`src/infrastructure/http/response.ts`:** supplies `fieldError`, `generateReject` and the `ResponseReject` type. `plan` can return a `ResponseReject`.
- **`src/infrastructure/persistence/versioning.ts`:** `carryVersion` is imported here. Its use falls in the part of the file not shown.
- **`src/modules/locales/*`** (`module.ts`, `model.ts`): the translation and locales module, which implements and registers the port. The `module.ts` registration is inferred from the file's doc comment and graph adjacency.
- **`src/modules/notes/services/crud.ts` and `personal-data.ts`:** note services that act as callers of the port's resolve, write, and hard-delete and erasure removal paths. The notes integration tests (`capabilities.test.ts`, `service.test.ts`) exercise it.
- **`src/kernel/middlewares/locale-preview.ts`:** binds the preview flag in the locale context that `previewDraftTag` reads.
- **`src/app.ts` and `scenarios/products.ts`:** neighbors in the dependency graph. The visible portion of this file does not show how they interact with it.

## Notes
- No port registered is a valid state. The entry points degrade to no-ops, so callers need not check whether translation is wired up.
- `removeTranslations` is meant for hard delete and erasure only. A soft delete is a restore candidate, so removing its translations would leave a restored entity without translated text.
- `write` expects the caller to have written its own document first, in the same `session`, because each row is stamped with a digest of the entity's current text. It also does not validate, so skipping `plan` can corrupt data.
- Removals driven by a `null` in a PATCH, or by a language's own delete cascade, happen inside the translation module itself and do not go through this port.
- Draft-language text is only reachable through an explicit preview request. Workers and stored snapshots (`runWithLocale`) never produce a draft tag, so draft text cannot reach messages that outlive the request.
- See `docs/understand/i18n.md#tier-3-user-authored-content`.
