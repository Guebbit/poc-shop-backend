---
source: src/kernel/translation.ts
source_sha256: 557e34216ef4b4a45c966299fe1fa288612b52a6df61c29e717777f51ef83f53
context_sha256: f11125e3dfa4d042e97278445acdd853485b11f21dde385ec67f8b6aec14fcc8
generated_at: 2026-12-15T06:07:24.504886+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/translation.ts

## Purpose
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
