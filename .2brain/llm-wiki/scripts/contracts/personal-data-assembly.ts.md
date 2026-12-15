---
source: scripts/contracts/personal-data-assembly.ts
generated_at: 2026-12-15T05:57:43.965907+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/personal-data-assembly.ts

## Purpose
Builds the schema of the `POST /account/export` response from what each module declares about its own section. Modules list their contribution under an `x-personal-data` key in their own `openapi.yaml`. This file adds one property per declared section to the `AccountExportResponse` stub in `src/modules/account/openapi.yaml`, in a staged copy. Removing a module removes its section, so no hand-maintained list exists.

## Key elements
- `PersonalDataSection` (interface): one declared section, with `module`, `key` (the property name), `required`, and `schema`. Its `$ref`s are still relative to the declaring module's file.
- `readPersonalDataSections(modulesRoot, modules)`: reads each module's fragment from disk through `readModuleFragment`. It skips modules with no `openapi.yaml`. It returns sections in the order of `modules`, with `required` defaulting to `true`.
- `assemblePersonalData(ownerText, sections)`: pure text-to-text function. It parses the account YAML and finds `components.schemas.AccountExportResponse`. It adds each section to `properties`, and to `required` when the section is required. It returns YAML with `lineWidth: 0` and `indent: 4`. It throws if the stub is missing, if `properties` or `required` is missing or malformed, or if a key is declared twice.
- `stageExportSchema(stagedModulesRoot, modulesRoot, modules)`: the single entry point the bundler calls. It rewrites the staged `account/openapi.yaml` (under the staged modules root) in place, using declarations read from the real modules. If the staged account file doesn't exist, it does nothing.
- `retarget` (private): rewrites in-file `$ref`s (`#/...`) to `../<module>/openapi.yaml#/...`, so they still resolve once the schema is copied into the account document. Cross-file refs are left alone.

## Relationships
- `scripts/contracts/fragments.ts`: supplies `readModuleFragment`, used to load and parse each module's `openapi.yaml`.
- `scripts/contracts/openapi-bundle.ts`: the bundler is the caller of `stageExportSchema`, per the doc comment.
- `tests/unit/scripts/contracts/personal-data-assembly.test.ts`: the unit tests for this module.

## Notes
- Declarations are read directly from disk rather than through `redocly bundle`. Bundling only follows `$ref` chains and can't see a top-level key that nothing references.
- `assemblePersonalData` does no disk I/O. Only `stageExportSchema` writes, and only to the staged copy.
- The account module and the `AccountExportResponse` name are hardcoded constants (`EXPORT_OWNER`, `EXPORT_SCHEMA`).
- `retarget` assumes every fragment sits at the same directory depth, so `../<module>/openapi.yaml` is valid from the account file.
- The order of sections in `modules` determines property order in the output.
