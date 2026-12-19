---
source: src/modules/locales/module.ts
source_sha256: a666556d0f44b481dcf1924be3c64e941f88b3c6eb99eaff95f3767595196995
context_sha256: 8c7532bfae1946297be99dc38a0f0fa4779c9c46cc9ce9b797d68feb96af621c
generated_at: 2026-12-19T11:34:46.249842+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/module.ts

## Purpose
Manifest entry for the `locales` module. It declares the module's routes, config, and personal-data handling. It also wires the module into the kernel once every enabled module is known, by installing the translation port and the locale override provider. Per the header, the module has two tiers that never merge: deployed files loaded into i18next at boot, and runtime overrides stored one row per (language, app, key). Neither tier is awaited on the request path.

## Key elements
- **`onRegistered(modules)`** runs after all enabled modules are known. It does four things:
  - Registers a locale override provider that calls `localeService.readLocaleOverlay()`.
  - Registers the translation port (see below).
  - Passes `resolveTranslatables(modules)` to `localeService.setTranslatables`.
  - Passes `resolveLanguageNeutralReads(modules)` to `setLanguageNeutralReads`.
- **Translation port**, registered with `registerTranslationPort`. Its members are:
  - `resolve` batches translation lookups for read-path decorators.
  - `removeAll` deletes an entity's translations during hard delete or erasure.
  - `search` finds entity ids by field match.
  - `plan` and `write` come from `services/translations` (`planForPort`, `writeForPort`). Callers use them to validate and apply the translations half of a write.
  - `readAll` returns a `Map` of locale to fields, for admin language tabs.
  - `readServed` returns the same kind of `Map`, built from served translations.
  - `canPreviewDrafts` is true unless `hasAnonymousReadScope(localeService.callerScope, caller)`.
- **Default export** is an object that `satisfies AppModule`. Its fields are:
  - `name: 'locales'`.
  - `mounts`: the `router` at `/locales`.
  - `languageNeutralReads`: `/locales`, `/locales/apps`, `/locales/{locale}`, `/locales/{locale}/messages`, `/locales/{locale}/dictionary`.
  - `config`: `[localesConfig.slice]`.
  - `onRegistered`.
  - `locales`: the module's own `locales` directory, used for its own error messages.
  - `personalData`: a `translationAttribution` section.

## Relationships
- **`./routes`, `./services`, `./repository`, `./config`**: the module supplies its router, `localeService`, `translationRepository`, and config slice.
- **`./services/translations`**: supplies `planForPort` and `writeForPort` for the port's `plan` and `write`.
- **`@kernel/registry`**: provides the `AppModule` type and the `resolveTranslatables` and `resolveLanguageNeutralReads` helpers.
- **`@kernel/translation`**: `registerTranslationPort` installs this module's implementation. Callers such as product create and update reach it through the port.
- **`@infrastructure/i18n`**: `registerLocaleOverrideProvider` feeds runtime overrides into `t()`.
- **`@infrastructure/http/middlewares/locale`**: `setLanguageNeutralReads` tells `attachLocale` which reads carry no language, since it runs before routing.
- **`@kernel/access/query`**: `hasAnonymousReadScope` supports the draft-preview check.
- **`openapi.yaml`**: documents the module's HTTP surface.
- **Integration tests**: `erasure`, `erased-staff-attribution`, and `product-write` cover this module's behavior.

## Notes
- Ports are registered inside `onRegistered`, not at import time. Importing this file, for a type or in a test, installs nothing. Only `registerModules` running `onRegistered` does.
- The header says nothing outside the module imports `localeService` or the model types from `./index.ts`. Other code reaches i18n through `@infrastructure/i18n`. The one exception is the `app` tier, which supplies the `translatables` lookup this module cannot collect itself.
- `personalData.collect` resolves `undefined`, so the section appears in no export. `erase` calls `translationRepository.forgetTranslator(userId, session)`, which clears the staff `translatedBy` pointer when that account is erased. The pointer is a user id, not a copy of any data, and is not end-customer data.
