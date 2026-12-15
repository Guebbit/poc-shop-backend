---
source: src/modules/locales/services/languages.ts
source_sha256: 295c41055c2c3da1c8efd466a09a8e6e58939dc8a044646498ddd380525879ff
context_sha256: facba21622125841ad3b6c33c5bf7f993bd2d300e07c29eaada17af05dcc88fd
generated_at: 2026-12-14T12:53:57.571861+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/services/languages.ts

## Purpose
Service layer for language (locale) rows: registering, editing, activating/deactivating, and removing a language together with everything translated into it. It also hosts the shared rules other services reuse: what "language not found" looks like, and that a write under an unknown app is refused (it would store invisible copy). Reads filtered by an unknown app need no rule, since they naturally return an empty page.

## Key elements
- `languageNotFound()`: the standard 404 reject (`LOCALE_LANGUAGE_NOT_FOUND`) used across the module's routes.
- `rejectUnknownApp(app)`: returns a 422 reject (`LOCALE_APP_UNKNOWN`) if `isKnownApp` fails, otherwise `undefined`.
- `createLanguage(payload, context?)`: normalizes the tag and returns 409 if it exists. Otherwise it creates the row with trimmed names, direction defaulting to `ltr` and `active` defaulting to `true`. It then audits, refreshes the overlay and returns 201.
- `updateLanguage(tag, payload, context?)`: edits `name`, `nativeName` and `direction`, assigning only fields that are not `undefined`. It builds the audit metadata with `auditChanges` before the assignments, saves, audits and refreshes the overlay. It does not change `active`.
- `activateLanguage` / `deactivateLanguage`: thin wrappers over the private `setActive`. That function returns 409 if the language is already in the target state, and 409 if deactivating the fallback locale. Otherwise it saves, clears translatable caches, audits and refreshes the overlay.
- `removeLanguage(tag, context?)`: refuses the fallback locale (409). Otherwise it calls `deleteLocaleCascade`, clears translatable caches, audits the removed entry and translation counts, refreshes the overlay, and returns `{ removedEntries, removedTranslations }`.
- Private helpers: `clearTranslatableCaches` and `rejectFallbackLocale` (409 `LOCALE_LANGUAGE_IS_FALLBACK`).

## Relationships
- `../repository` (`localeRepository`): `findByTag`, `create`, `save` and `deleteLocaleCascade` do all persistence.
- `../model`: supplies `normalizeTag` and the `LocaleDocument` type.
- `../apps`: `isKnownApp` backs `rejectUnknownApp`.
- `../audit`, `@infrastructure/observability/audit` and `audit-changes`: `localeAuditActions` supplies the action names, `recordAudit` emits them, and `auditChanges` builds the diff metadata for updates.
- `@infrastructure/i18n`: `t` for messages and `getFallbackLocale` for the fallback guard.
- `@infrastructure/http/response`: `generateReject` and `generateSuccess` build all return values.
- `@infrastructure/adapters/cache`: `invalidateCacheTagsLogged` is used with `translatableCacheTags()` from `./translatables`.
- `./overlay`: `refreshOverlayNow` is called after every successful mutation, so the worker's in-memory served-language list updates immediately.
- Sibling services (`entries`, `messages`, `capabilities`) are graph neighbors of this file. They are expected to reuse `languageNotFound` and `rejectUnknownApp`, but this file does not import them.

## Notes
- The fallback locale can be neither deactivated nor deleted, because every translatable entity's own text is written in it.
- Audit emits are skipped when `context` is omitted. Tests call these functions as plain helpers.
- Cached translated text is cleared on activate, deactivate and delete, but not on create or update.
- Concurrent creation of the same tag is caught by a unique index (E11000), which the shared interpreter maps to 409. The `findByTag` check exists mainly for the message.
- Deleting an active language is allowed directly. A confirm step is the client's job.
