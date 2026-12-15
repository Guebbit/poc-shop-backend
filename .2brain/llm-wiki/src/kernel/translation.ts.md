---
source: src/kernel/translation.ts
generated_at: 2026-12-14T11:22:05.630785+00:00
model: claude-code:claude-sonnet-5-5
---

# src/kernel/translation.ts

## Purpose
Defines the kernel's **translation port**. It is how read paths resolve user-authored content (a note's title, a page's description) into the caller's language. It is also how an owner's hard delete or erasure removes that entity's translation rows. The kernel declares the hook and the translation module registers the implementation, the same pattern as `src/kernel/authentication.ts`'s `AuthResolver`. Decorators over `createRepository` can therefore use translations without importing `src/modules/*` and creating a cycle.

## Key elements
- **Types**
  - `TranslatedFields`: field name to string. A missing key means untranslated.
  - `TranslationFieldChanges`: an RFC 7396-style write. A string sets the field, `null` clears it, and an absent key leaves it alone.
  - `TranslationOrigin`: `'machine' | 'human'`.
  - `TranslationBatch`: locale tag to `{ fields, origin? }`, or `null` to delete that locale's row.
  - `TranslationWriteSlot` and `TranslationWritePlan`: the validated output of `plan`, as upsert or delete slots per locale.
- **`TranslationPort`**: the interface the translation module supplies.
  - `resolve`: batch lookup of fields across a locale-candidate chain, optionally including a `draftTag`.
  - `removeAll`: removes every locale's rows for the given entities, optionally in a session.
  - `search`: returns entity ids whose translated fields match an already regex-escaped pattern.
  - `canPreviewDrafts`: whether the caller may read draft languages.
  - `plan`: validates a batch without writing and without needing an entity id.
  - `write`: applies an already-validated plan.
  - `readAll`: all locales' rows for one entity.
  - `readServed`: only served locales (enabled languages plus the fallback).
- **`registerTranslationPort(port?)`**: sets or replaces the module-level port. Calling it with no argument unregisters it.
- **`resolveTranslations`**, **`removeTranslations`**, **`searchTranslatedEntityIds`**: safe wrappers around the port.
- **`previewDraftTag()`**: returns the ambient locale only when the request's locale context is a preview. Otherwise it returns `undefined`.
- **`canPreviewDraftLanguages(caller)`**: delegates to the port and returns `false` when no port is registered.
- **`isTranslationAvailable()`**: returns whether a port is registered.
- **`planTranslations`**: the validate half of a write. It is documented as falling back when no port is registered, but its body is outside the visible excerpt. The file also imports `fieldError`, `generateReject`, `t`, `getCurrentLocale`, `getFallbackLocale` and `carryVersion`, which suggests further helpers in the rest of the file.

## Relationships
- **`@infrastructure/i18n`** (`catalog.ts`, `context.ts`, `index.ts`): supplies `t`, `getCurrentLocale`, `getFallbackLocale`, `getLocaleContext` and `localeCandidatesFor`. The candidate-chain maths lives there, not here. `previewDraftTag` reads the preview flag from the locale context.
- **`@infrastructure/http/response`**: provides `fieldError`, `generateReject` and the `ResponseReject` type, which `plan` can return.
- **`@infrastructure/persistence/versioning`**: provides `carryVersion`.
- **`src/kernel/middlewares/locale-preview.ts`**: binds the preview locale context that `previewDraftTag` reads.
- **`src/modules/locales/*`** (`module.ts`, `model.ts`, `services/translations.ts`): the translation module that implements and registers the port. The `origin` enum in its model is held equal to `TranslationOrigin`.
- **`src/modules/notes/services/crud.ts` and `personal-data.ts`**: note services that consume the port, for resolving, writing and removal on hard delete or erasure. This is inferred from the file's stated purpose.
- **Tests and wiring** (`src/app.ts`, `scenarios/products.ts`, the notes integration tests): other graph neighbors, not described in the visible content.

## Notes
- With no port registered, `resolveTranslations`, `removeTranslations` and `searchTranslatedEntityIds` return an empty map, `0` and `[]`. Callers never need to branch, and unit tests that skip the translation module still work.
- `removeAll` is only for **hard delete and erasure**. It is never called for a soft delete, because a restored entity would lose its translated text.
- `removeAll` is the only removal shape on the port. PATCH `null` and language-delete cascades happen inside the translation module against its own repository.
- `write` does no validation, so callers must run `plan` first. It also does not touch the entity's cache tag or an audit trail. The caller writes its own document first, in the same session, because each row is stamped with a digest of the entity's current text.
- `previewDraftTag` only returns a tag for a request the preview middleware bound. Workers and stored snapshots (`runWithLocale`) never do, so draft text cannot leak into messages that outlive the request.
- `search` expects a pre-escaped pattern.
