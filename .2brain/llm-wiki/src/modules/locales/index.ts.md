---
source: src/modules/locales/index.ts
source_sha256: 08e4b800c99f8630439bc0925c269e5e8417bda3d1f2ad3e3ae1009275a2a77b
context_sha256: 50b43ded24d162925fd17c6304a8a27ad8498381bc503d1e88f35ee1dbd5e7ef
generated_at: 2026-12-14T12:52:07.529914+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/locales/index.ts

## Purpose
Public barrel for the `locales` module. It is the only surface that sibling modules may import. It re-exports the module's service API and its model types, so other modules never reach into internal files.

## Key elements
- `export * from './services'`: re-exports everything the services barrel publishes. The header names `localeService` as the only name anything outside `services/` imports.
- `export type * from './model'`: re-exports the types from the module's model only, so no runtime values come through this line.
- `deriveBaseLanguage`: deliberately not exported. The header says nothing outside this module resolves a language tag.

## Relationships
- `src/modules/locales/services/index.ts`: the source of the value exports. This file adds no list of its own beside the services barrel, which owns that list.
- `src/modules/locales/model.ts`: the source of the type-only exports.
- Integration and contract tests import through this barrel: `src/modules/notes/tests/integration/translations.test.ts`, `src/modules/products/tests/contract/api.contract.test.ts`, `src/modules/products/tests/integration/language-search.test.ts`, `src/modules/products/tests/integration/translation-search.test.ts`, `tests/integration/sitemap-languages.test.ts` and `tests/integration/sitemap-products.test.ts`.

## Notes
- The file has no logic. Changing what the module exposes means changing the `services` barrel or the module's model, not this file.
- The header links to `docs/modules/locales.md#its-neighbourhood` and `docs/understand/strategic-ddd.md#_5-published-language-—-the-barrel` for the import rule and the barrel pattern.
