---
source: src/modules/locales/services/index.ts
source_sha256: 698dc2e04270c45fdb8926bafc0b8a83829daeb92c269154ade7ba82cd87f302
context_sha256: 00fc7d8e95550d1302d51db74310f54159d52bc65e4418c8150a3c65b8038973
generated_at: 2026-12-14T12:53:48.046192+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/services/index.ts

## Purpose
Barrel for the locale service layer. It gathers the service functions from the sibling files (`./keys`, `./capabilities`, `./actions`, `./languages`, `./entries`, `./messages`, `./translatables`, `./translations`) and exposes them as one object, `localeService`. The module doc says these functions write the override tier, and that `t()` and the locale middleware never await them. Overrides reach `t()` only through an overlay that is rebuilt off the request path.

## Key elements
- `localeService` is the only export. The file's own comment says it is the one name that controllers, `module.ts` and tests import from `services/`. There are no loose re-exports beside it.
- The functions are grouped by the file they come from:
  - **Keys** (`./keys`): `buildMessageTree`, `findUnsafeKeySegment`, `findKeyCollision`, `findBatchCollision`, `findDuplicateKey`.
  - **Capabilities and language description** (`./capabilities`): `isRightToLeft`, `describeLanguage`, `staticCapability`, `dynamicCapability`, `mergeCapabilities`, `readDynamicTier`, `callerScope`, `readStanding`, `listCapabilities`, `readLanguage`, `describeStoredLanguage`.
  - **Actions** (`./actions`): `standingOn`, `languageActions`.
  - **Apps** (`../apps`): `listApps`.
  - **Languages** (`./languages`): `createLanguage`, `updateLanguage`, `activateLanguage`, `deactivateLanguage`, `removeLanguage`.
  - **Entries** (`./entries`): `searchEntries`, `getEntry`, `createEntry`, `updateEntry`, `removeEntry`, `importEntries`.
  - **Messages** (`./messages`): `readMessages`, `readApiOverrides`, `readLocaleOverlay`.
  - **Translatables** (`./translatables`): `setTranslatables`.
  - **Entity translations** (`./translations`): `getEntityTranslations`, `updateEntityTranslations`, `replaceEntityTranslations`.
  - **Model helpers** (`../model`): `localeDisplayName`, `normalizeTag`.

## Relationships
- **Controllers.** Every file in `controllers/` listed as a neighbor (`get-locales`, `post-locale`, `update-locale`, `delete-locale`, `post-locale-activation`, the locale-entry controllers, `get-locale-messages`, `get-locale-apps`, and the entity-translation controllers) is a consumer. They reach the service layer through `localeService`.
- **`../apps`** provides `listApps`. `get-locale-apps.ts` is the matching controller, although this file doesn't show which controller calls which function.
- **`../model`** is the persistence layer. Controllers may not import it directly, so `localeDisplayName` and `normalizeTag` are re-exposed here. The inline comment says two controllers use them to validate display names.

## Notes
- Adding a service function means importing it and adding it to the `localeService` object. The file comment deliberately avoids a second list of names.
- The docs say the layout is one file per flow, and they point to `docs/understand/layers.md`.
- `localeDisplayName` and `normalizeTag` are model helpers, not service flows. They sit on the object only because of the persistence-wall rule.
