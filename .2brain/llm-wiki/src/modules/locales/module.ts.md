---
source: src/modules/locales/module.ts
source_sha256: a666556d0f44b481dcf1924be3c64e941f88b3c6eb99eaff95f3767595196995
context_sha256: d67d28f77b935ca77d84e8a05daa01a5120721758f015c0ccfca296e14eb665e
generated_at: 2026-12-14T12:52:44.528688+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/module.ts

## Purpose
Manifest entry for the `locales` module. It declares the module's routes, config, own message files and personal-data handling. Its `onRegistered` hook installs the module's kernel ports and wires the i18n and locale-middleware pieces that need the full list of enabled modules. The header comment describes two tiers that never merge: deployed dictionary files loaded into i18next at boot, and runtime overrides stored by this module. Neither is awaited on the request path.

## Key elements
- **`onRegistered(modules)`** runs once every enabled module is known. It:
  - registers the locale override provider (`() => localeService.readLocaleOverlay()`) with `@infrastructure/i18n`;
  - registers the translation port with the kernel;
  - calls `localeService.setTranslatables(resolveTranslatables(modules))`;
  - calls `setLanguageNeutralReads(resolveLanguageNeutralReads(modules))`.
- **Translation port** (`registerTranslationPort`) has these members:
  - `resolve` → `translationRepository.resolveEntityFields`
  - `removeAll` → `removeEntityTranslations`
  - `search` → `findEntityIdsByFieldMatch`
  - `plan` / `write` → `planForPort` / `writeForPort`
  - `readAll` → `findEntityTranslations`, mapped to `Map<locale, fields>`
  - `readServed` → `findServedEntityTranslations`, mapped the same way
  - `canPreviewDrafts` → `!hasAnonymousReadScope(localeService.callerScope, caller)`
- **Default export** (`satisfies AppModule`):
  - `name: 'locales'`
  - `mounts`: `router` at `/locales`
  - `languageNeutralReads`: `/locales`, `/locales/apps`, `/locales/{locale}`, `/locales/{locale}/messages`, `/locales/{locale}/dictionary`
  - `config: [localesConfig.slice]`
  - `onRegistered`
  - `locales`: the module's own `locales` directory, `path.join(__dirname, 'locales')`
  - `personalData`: one section, `translationAttribution`

## Relationships
- `@kernel/registry` supplies the `AppModule` type, `resolveTranslatables` and `resolveLanguageNeutralReads`.
- `@kernel/translation` supplies `registerTranslationPort`.
- `@infrastructure/i18n` supplies `registerLocaleOverrideProvider`.
- `@infrastructure/http/middlewares/locale` supplies `setLanguageNeutralReads`, which `attachLocale` needs because it runs before routing.
- `@kernel/access/query` supplies `hasAnonymousReadScope`, used for draft previews.
- `./routes` supplies `router`, and `./config` supplies `localesConfig`.
- `./services` supplies `localeService`, and `./services/translations` supplies `planForPort` and `writeForPort`.
- `./repository` supplies `translationRepository`, which backs the port and the personal-data erasure.
- The integration tests `product-write`, `erasure` and `erased-staff-attribution` exercise this module.

## Notes
- Ports are registered inside `onRegistered`, not at import time. Importing the file (for a type or a test) installs nothing.
- Nothing outside the module imports `localeService`. Other code reaches i18n through `@infrastructure/i18n`. The `app` tier is the only exception, because it alone knows which modules exist and supplies the `translatables` lookup.
- Personal data: `translatedBy` is a staff user-id pointer, set by `src/modules/locales/services/translations.ts`. `collect` resolves `undefined`, so the section never appears in an export. `erase` calls `translationRepository.forgetTranslator(userId, session)`.
- The module ships its own `locales` directory so its 409 key-collision errors reach admins in their requested language.
