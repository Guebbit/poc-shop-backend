---
source: scripts/contracts/personal-data-assembly.ts
generated_at: 2026-12-14T10:19:33.208347+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/personal-data-assembly.ts

## Purpose
Builds the schema for the `POST /account/export` data export from declarations spread across modules. Each module lists its section under `x-personal-data` in its own `openapi.yaml`. This file adds one property per section to the stub of `AccountExportResponse` in `src/modules/account/openapi.yaml`, so removing a module removes its section with no central hand-maintained list. The assembly logic is pure: it takes text and declarations and returns text, and the caller owns the disk.

## Key elements
- `PersonalDataSection`: interface with `module`, `key` (property name in the export), `required` and `schema` (with `$ref`s still relative to the declaring module's file).
- `readPersonalDataSections(modulesRoot, modules)`: reads each module's `openapi.yaml` through `readModuleFragment` and returns its `x-personal-data` entries in the order of `modules`.
  - Modules without an `openapi.yaml` are skipped.
  - `required` defaults to `true`.
  - Schemas are passed through `retarget`.
- `retarget` (internal): rewrites in-file `$ref`s (`#/...`) to `../<module>/openapi.yaml#/...`, so they still resolve once copied into the owner's document. Cross-file refs are left unchanged.
- `assemblePersonalData(ownerText, sections)`: parses the owner's YAML and finds `components.schemas.AccountExportResponse`. Adds each section to its `properties`, and to `required` when the section is required. Returns the YAML re-serialized with `lineWidth: 0, indent: 4`.
- `stageExportSchema(stagedModulesRoot, modulesRoot, modules)`: the one entry point the bundler calls. It reads declarations from the real modules, then rewrites the staged copy of `src/modules/account/openapi.yaml`. It does nothing if the staged copy has no `account` owner.
- `EXPORT_OWNER` (`'account'`) and `EXPORT_SCHEMA` (`'AccountExportResponse'`): constants, not exported.

## Relationships
- `./fragments`: supplies `readModuleFragment`, which loads and parses a module's `openapi.yaml` for `readPersonalDataSections`.
- `./openapi-bundle`: the bundler that calls `stageExportSchema` on its staged module tree. The file's docs describe it as the one call the bundler makes.
- `tests/unit/scripts/contracts/personal-data-assembly.test.ts`: the unit test for this module.

## Notes
- `assemblePersonalData` throws in three cases:
  - The `AccountExportResponse` stub is missing.
  - The stub lacks a `properties` map or a `required` sequence.
  - Two modules declare the same key. The error names the second module.
- Declarations are read directly from disk rather than through `redocly bundle`. The bundler only follows `$ref` chains and cannot see a top-level key that nothing references.
- `retarget` assumes every fragment sits at the same directory depth, which is why cross-file relative refs need no rewriting.
- The sections are read from the real modules, but the stub is rewritten only in the staged copy. The real `src/modules/account/openapi.yaml` is never modified.
