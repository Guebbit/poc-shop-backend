---
source: src/modules/locales/audit.ts
source_sha256: 989a4d56152eae4986edf684c95f70d96884bbb7124c43b46b1e4fc31e8af60d
context_sha256: 3e2241eb0d9f58df18d397e60d999250d61ee56bb94df85875a680104996a601
generated_at: 2026-12-14T12:51:36.120586+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/audit.ts

## Purpose
Declares the audit action strings that the locales module emits. Every action corresponds to a write that changes what users read. Reads are deliberately not audited, so these rows are the only history. The actions are registered through TypeScript module augmentation rather than a shared enum (the rationale is documented in `src/modules/account/audit.ts`).

## Key elements
- **`localeAuditActions`**: a `const` object that maps constant names to action strings. Call sites use the constant names.
  - Locale lifecycle: `ADMIN_LOCALE_CREATED`, `ADMIN_LOCALE_UPDATED`, `ADMIN_LOCALE_ACTIVATED`, `ADMIN_LOCALE_DEACTIVATED` and `ADMIN_LOCALE_DELETED`. They map to `admin.locale.*`.
  - Locale entry: `ADMIN_LOCALE_ENTRY_CREATED`, `ADMIN_LOCALE_ENTRY_UPDATED` and `ADMIN_LOCALE_ENTRY_DELETED`. They map to `admin.locale_entry.*`.
  - `ADMIN_LOCALE_ENTRY_IMPORTED` (`admin.locale_entry.imported`): one action for both bulk routes. The mode goes in the metadata. This gives compliance queries a single prefix to filter on.
  - `ADMIN_TRANSLATION_UPDATED` (`admin.translation.updated`): one row for the whole PATCH batch, upserts and deletes together. It is not one row per locale touched.
- **`AuditActionMap` augmentation**: adds a `locales` key to the `AuditActionMap` interface in `@infrastructure/observability/audit`. Its type is the union of the values of `localeAuditActions`. This merges the module's actions into the app-wide audit action union.

## Relationships
The file content does not show which files import it, so the exact call sites are not visible here.
- `src/modules/locales/services/entries.ts`, `src/modules/locales/services/languages.ts` and `src/modules/locales/services/translations.ts` are the likely emitters. They line up with the entry, locale and translation actions.
- `src/modules/locales/tests/integration/translations-core.test.ts` and `src/modules/locales/tests/integration/update-audit.test.ts` are integration tests in the same module. Their names suggest they cover audit behavior.

## Notes
- Action names must follow `noun.noun.verb`, with snake_case segments. The doc comment says `tests/cross-cutting/audit-actions.test.ts` enforces this.
- Adding an action means adding it to `localeAuditActions`. The `AuditActionMap` union picks it up automatically.
- The two bulk import modes and the multi-locale translation PATCH each share one action on purpose. Differences are carried in metadata.
