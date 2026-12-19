---
source: src/kernel/translation.ts
<<<<<<< HEAD
source_sha256: 557e34216ef4b4a45c966299fe1fa288612b52a6df61c29e717777f51ef83f53
context_sha256: f11125e3dfa4d042e97278445acdd853485b11f21dde385ec67f8b6aec14fcc8
generated_at: 2026-12-15T06:07:24.504886+00:00
=======
generated_at: 2026-12-19T06:15:42.653743+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/kernel/translation.ts

## Purpose
<<<<<<< HEAD
Defines the kernel's translation port. It is how read paths resolve user-authored content (a note's title, a page's description) into a caller's language, and how an owner's hard delete or erasure removes its translation rows. The translation module registers the port, in the same way a sign-in module registers `src/kernel/authentication.ts`'s `AuthResolver`. Decorators over `createRepository` can therefore depend on this file without importing `src/modules/*` and creating a cycle.

## Key elements
- **Types**
  - `TranslatedFields`: field name to string. An absent key means untranslated, never an empty string.
  - `TranslationFieldChanges`: RFC 7396-style write for one locale. A string sets the field, `null` clears it, and an absent key leaves it alone.
  - `TranslationOrigin`: `'machine' | 'human'`.
  - `TranslationBatch`: locale tag to `{ fields, origin? }`, or `null` to delete that locale's row.
  - `TranslationWriteSlot` and `TranslationWritePlan`: the validated result of planning, as upsert or delete slots per locale.
- **`TranslationPort`**: the interface the translation module supplies. Its methods are:
  - `resolve`: batch-resolves fields for entities across a locale-candidate chain in one query. It takes an optional `draftTag`.
  - `removeAll`: deletes every locale row for the given entities, optionally inside a session.
  - `search`: returns ids of entities whose translated fields match an already regex-escaped pattern.
  - `canPreviewDrafts`: whether a caller may read draft-language text.
  - `plan`: validates a batch without writing, and needs no entity id.
  - `write`: applies a validated plan. It never validates, and it does not touch cache tags or audit trails.
  - `readAll`: every locale's row for one entity.
  - `readServed`: the same, limited to served languages plus the fallback.
- **`registerTranslationPort(port?)`**: sets or replaces the port. Calling it with nothing unregisters it.
- **`resolveTranslations`**, **`removeTranslations`**, **`searchTranslatedEntityIds`**: guarded entry points. With no port, or an empty id list for resolve and remove, they return an empty map, `0`, or `[]` without querying.
- **`previewDraftTag()`**: returns the ambient locale when the request context has `preview` set, and `undefined` otherwise.
- **`canPreviewDraftLanguages(caller)`**: delegates to the port, and is `false` when no port is registered.
- **`isTranslationAvailable()`**: whether a port is registered.
- **`planTranslations`**: the validate half of a write. It is referenced in the docs as falling back when the module is absent. Its body is not shown in the visible portion.

## Relationships
- **`@infrastructure/i18n`** (`index.ts`, `catalog.ts`, `context.ts`): imports `t`, `getCurrentLocale`, `getFallbackLocale`, `getLocaleContext` and `localeCandidatesFor`. `previewDraftTag` reads the locale context. `localeCandidatesFor` stays in i18n as pure chain maths.
- **`@infrastructure/http/response`**: supplies `fieldError`, `generateReject` and the `ResponseReject` type used by `plan`'s rejection result.
- **`@infrastructure/persistence/versioning`**: `carryVersion` is imported here.
- **`src/modules/locales/*`** (`module.ts`, `model.ts`): the translation module's side of the port. It registers the port from `onRegistered`. The model's origin enum is held equal to `TranslationOrigin`.
- **`src/modules/notes/services/crud.ts` and `personal-data.ts`**: consumers on the notes write, hard-delete and erasure paths.
- **`src/kernel/middlewares/locale-preview.ts`**: binds the preview flag in the locale context that `previewDraftTag` reads.
- **`src/app.ts`**, **`scenarios/products.ts`** and the notes integration tests (`capabilities.test.ts`, `service.test.ts`): wiring, scenario and test consumers.

## Notes
- **Soft delete**: `removeAll` is for hard delete and erasure only. A soft delete is a restore candidate, and its translations must survive it.
- **Single removal shape**: a PATCH `null` and a language's own delete cascade are handled inside the translation module against its own repository, not through this port.
- **Unregistered is valid**: with no port, callers get empty or no-op results, so they need no branching.
- **Write ordering**: `write` stamps each row with a digest of the entity's current text. The caller must write its own document first, in the same `session`.
- **Skipping `plan`**: calling `write` without a prior `plan` can corrupt data.
- **Draft safety**: `previewDraftTag` is only set for requests bound by the preview middleware. Workers and stored snapshots (`runWithLocale`) never get it, so draft text cannot reach a message that outlives the request.
=======
The kernel's "translation port": the hook through which read paths resolve user-authored content (a note's title, a page's description) into the caller's language, and through which an owner's hard delete or erasure removes its translation rows. The translation module registers an implementation at startup, the same pattern as `AuthResolver` in `src/kernel/authentication.ts`. Decorators over `createRepository` can therefore depend on the port without importing `src/modules/*` and creating a cycle.

## Key elements
- **Types**
  - `TranslatedFields` is a map of field name to string. An absent key means untranslated.
  - `TranslationFieldChanges` is an RFC 7396-style write for one locale: a string sets the field, `null` clears it, and an absent key leaves it alone.
  - `TranslationOrigin` is `'machine' | 'human'`.
  - `TranslationBatch` maps a locale tag to `{ fields, origin? }`, or to `null` to delete that locale's row.
  - `TranslationWriteSlot` and `TranslationWritePlan` hold a validated batch, as upsert or delete slots per locale, ready for `write`.
- **`TranslationPort`** is the interface the translation module implements:
  - `resolve` fetches translated fields for many entities in one query. It takes the caller's locale candidate chain and an optional `draftTag`.
  - `removeAll` deletes every locale's rows for the given entities. It accepts an optional `ClientSession`.
  - `search` returns the entity ids whose translated fields match an already regex-escaped pattern.
  - `canPreviewDrafts(caller)` says whether the caller may read draft languages.
  - `plan` validates a batch without writing and returns a `TranslationWritePlan` or a `ResponseReject`. It needs no entity id, so a caller can validate before the entity exists.
  - `write` applies an already-validated plan. It does not touch cache tags or audit trails.
  - `readAll` returns every locale's row for one entity, for editor forms.
  - `readServed` returns only served locales (switched on, plus the fallback). Messages that outlive their entity use it.
- **`registerTranslationPort(port?)`** sets or replaces the module-level port. Calling it with no argument clears it.
- **Entry points** that wrap the port:
  - `resolveTranslations` returns an empty map when nothing is registered or the id list is empty.
  - `removeTranslations` returns 0 when nothing is registered or the list is empty.
  - `searchTranslatedEntityIds` returns `[]` when nothing is registered.
  - `previewDraftTag()` returns the ambient locale only if the request context is marked as a preview.
  - `canPreviewDraftLanguages(caller)` returns `false` when no port is registered.
  - `isTranslationAvailable()` returns whether a port is registered.
  - `planTranslations` is the validate half of a write. Its documented behavior when unregistered falls back to the default language. The rest of the file is not shown here, so the details are not covered.

## Relationships
- **`@infrastructure/i18n`** (`catalog.ts`, `context.ts`, `index.ts`): this file imports `t`, `getCurrentLocale`, `getFallbackLocale`, `getLocaleContext` and `localeCandidatesFor`. `previewDraftTag` reads the locale context's `preview` flag. `localeCandidatesFor`, which does pure locale-chain maths with no port, stays in the i18n package.
- **`src/kernel/middlewares/locale-preview.ts`**: it binds the preview locale context that `previewDraftTag` reads.
- **`@infrastructure/http/response`**: provides `fieldError`, `generateReject` and the `ResponseReject` type. `plan` can return a `ResponseReject`.
- **`@infrastructure/persistence/versioning`**: this file imports `carryVersion`. The visible portion does not show how it is used.
- **`src/types/auth-context.ts`**: the `Caller` type used by `canPreviewDrafts`.
- **`src/modules/locales/*`** (`module.ts`, `model.ts`, `services/translations.ts`): the translation/locales module is the implementer. It registers the port from its own `onRegistered`. Its model's origin enum is kept equal to `TranslationOrigin`.
- **`src/modules/notes/services/crud.ts` and `personal-data.ts`**: these are consumers of the port, for reading, writing and removing note translations. The latter covers hard delete and erasure.
- **`src/app.ts`**: part of the dependency graph. The visible portion does not show how it uses this file.
- **Notes tests** (`capabilities.test.ts`, `service.test.ts`): integration tests that exercise the port.

## Notes
- `removeAll` is the only removal shape on the port. A PATCH `null` and a language's own delete cascade are handled inside the translation module against its own repository.
- Never call `removeTranslations` for a soft delete. A restored entity would lose its translated text.
- `write` never validates, so skipping `plan` first can corrupt data. The caller must write its own document first, in the same `session`. Each row is stamped with a digest of the entity's text as it stands.
- `write`'s plan slots carry no `origin`. The implementation defaults it.
- Draft-language text is only reachable through an explicit `draftTag` from a preview request. Workers and stored snapshots (`runWithLocale`) never produce one.
- Unregistered is a valid state, so unit tests that never import the translation module need no setup.
>>>>>>> core
