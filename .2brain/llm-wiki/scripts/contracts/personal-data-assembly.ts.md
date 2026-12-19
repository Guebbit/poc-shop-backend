---
source: scripts/contracts/personal-data-assembly.ts
generated_at: 2026-12-19T10:40:46.597483+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/personal-data-assembly.ts

## Purpose
Builds the schema for the data export (`POST /account/export`) from what each module declares about its own section. Modules list their contributions under `x-personal-data` in their own `openapi.yaml`. This file adds one property per declared section to the stub `AccountExportResponse` in the `account` module's staged `openapi.yaml`. Removing a module therefore removes its section, and no hand-maintained list is needed.

## Key elements
- `PersonalDataSection` — interface with `module`, `key` (property name), `required`, and `schema` (`$ref`s still relative to the declaring module's file).
- `readPersonalDataSections(modulesRoot, modules)` — reads each module's fragment from disk with `readModuleFragment`. It skips modules with no `openapi.yaml`. It returns sections in `modules` order, with `required` defaulting to `true` and each schema passed through `retarget`.
- `assemblePersonalData(ownerText, sections)` — takes the account module's YAML text and returns new YAML text. It finds `components.schemas.AccountExportResponse`, adds each section to `properties`, and appends the key to `required` when the section is required. Output is serialized with `lineWidth: 0` and `indent: 4`.
- `stageExportSchema(stagedModulesRoot, modulesRoot, modules)` — the only function the bundler calls. It reads the staged `account/openapi.yaml` (under the staged modules root), assembles it, and writes it back in place. If the staged tree has no `account/openapi.yaml`, it does nothing.
- `retarget` (internal) — rewrites in-file `#/...` `$ref`s to `../<module>/openapi.yaml#/...` so they still resolve once the schema is copied into the account document. Cross-file refs are left unchanged.

## Relationships
- `scripts/contracts/fragments.ts` — supplies `readModuleFragment`, used to parse each module's `openapi.yaml` and read its `x-personal-data`.
- `scripts/contracts/openapi-bundle.ts` — the caller. `stageExportSchema` is the single entry point it uses after copying fragments into the staging directory.
- `tests/unit/scripts/contracts/personal-data-assembly.test.ts` — the unit tests for this module.

## Notes
- `assemblePersonalData` is pure (text in, text out). Only `stageExportSchema` touches the disk.
- Declarations are read directly from the real modules, not through `redocly bundle`. The bundler follows only `$ref` chains and cannot see a top-level key that nothing references.
- `assemblePersonalData` throws if the stub schema is missing, if the stub lacks `properties` (a map) or `required` (a sequence), or if two modules declare the same key. The duplicate-key error names the second module.
- `retarget` assumes every fragment sits at the same directory depth, which is why relative cross-file refs are left alone.
- The owner module (`account`) and schema name (`AccountExportResponse`) are hard-coded constants.
