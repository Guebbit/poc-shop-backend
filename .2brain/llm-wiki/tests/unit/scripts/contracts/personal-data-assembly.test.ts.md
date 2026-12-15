---
source: tests/unit/scripts/contracts/personal-data-assembly.test.ts
source_sha256: e582d67f5dd6ec319250bd0d7719484b55b515f74c9b6820f6aabd56e10bf1f9
context_sha256: 0f4524cc3e11c66286354700fded0174ebf50f2f57ff8f8734946d7a23ebf016
generated_at: 2026-12-14T16:41:06.183523+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/contracts/personal-data-assembly.test.ts

## Purpose
Unit tests for `scripts/contracts/personal-data-assembly`, which builds the account export response schema by merging per-module `x-personal-data` declarations into the owner's (`account`) OpenAPI stub. The tests cover the pure assembly step as well as reading declarations from disk and staging a rewritten copy of the contract tree.

## Key elements
- **`OWNER`**: fixture YAML standing in for the account module's OpenAPI file. It has an `AccountExportResponse` schema with a required `exportedAt` property.
- **`section(over)`**: factory that builds a `PersonalDataSection`. Its defaults are module and key `widgets`, `required: true`, and an array schema whose items `$ref` a `Widget` schema in the widgets module's OpenAPI file.
- **`stubOf(text)`**: parses YAML and returns `components.schemas.AccountExportResponse`.
- **`describe('assemblePersonalData')`**: tests that:
  - a declared section becomes a property, and is added to `required` only when it is required;
  - an empty section list leaves the stub unchanged in meaning;
  - a key declared by two modules throws (`"widgets" is declared twice — the second is gadgets`);
  - an owner with no stub throws `declares no`.
- **`describe('readPersonalDataSections and stageExportSchema')`**: uses a temp directory (`mkdtempSync`) holding an `account` directory and a `widgets` directory, each with its own `openapi.yaml`. The widgets file declares `widgets` and `gizmos` sections. Tests that:
  - sections are read in module order, `required` defaults to true, and a missing module is skipped;
  - an in-file `$ref` (`#/components/schemas/Widget`) is rewritten to point at the declaring module's file, while a cross-file `$ref` is left alone;
  - `stageExportSchema(root, root, ['account', 'widgets'])` rewrites the owner file so its properties are `exportedAt`, `widgets`, `gizmos`;
  - `stageExportSchema` does not throw when the tree has no `account` directory.

## Relationships
- Imports `assemblePersonalData`, `readPersonalDataSections`, `stageExportSchema`, and the `PersonalDataSection` type from `scripts/contracts/personal-data-assembly.ts`, which is the only module under test.
- Uses `yaml` for parsing and `node:fs`, `node:os` and `node:path` for the temp-tree fixtures.

## Notes
- The temp directory is created in `beforeEach` and removed in `afterEach`.
- `stageExportSchema` is called with the same directory as both of its first two arguments. The test does not show what each argument means.
- `describe`, `it`, `beforeEach`, `afterEach` and `expect` are used as globals and are not imported.
