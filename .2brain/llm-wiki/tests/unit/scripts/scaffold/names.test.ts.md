---
source: tests/unit/scripts/scaffold/names.test.ts
source_sha256: b6213122616187bc8c97799dd130d6041141ced900d63ad9c42529457860dc8e
context_sha256: 9f1391f4ca5f8edb6c78d7e53befcf9a6dca37c7bd5a4e2187a2fafc32de7368
generated_at: 2026-12-14T16:49:58.422377+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/scaffold/names.test.ts

## Purpose
Unit tests for the name-derivation helpers in `scripts/scaffold/names.ts`. The scaffold templates all read these derived spellings, so an incorrect casing here would produce a wrong identifier in every generated file. The tests pin down which module and entity names are accepted and exactly what each derived spelling looks like.

## Key elements
- **`isValidModuleName` tests**
  - Accepts lowercase kebab-case such as `notes`, `field-notes` and `api-keys`.
  - Refuses uppercase, underscores, digits, leading or trailing hyphens, double hyphens and the empty string.
  - Digits are refused because the permission-key grammar is letters and dots only.
- **`isValidEntityName` tests**
  - Requires PascalCase letters only.
  - `FieldNote` is accepted. `fieldNote` and `Field-Note` are refused.
- **`deriveNames` tests**
  - For `field-notes`, the full result has these fields:
    - `kebab`
    - `identifier`
    - `entity`
    - `entityCamel`
    - `entitySnake`
    - `entityKebab`
    - `pluralKebab`
    - `plural`
    - `pluralCamel`
    - `basePath`
    - `words`
  - Singularisation is naive: `categories` becomes `Category`, `glass` becomes `Glass`, and `boxes` becomes `Boxe`.
  - An explicit second argument overrides the entity, as in `deriveNames('boxes', 'Box')`. This is the `--entity` fix for nouns the naive singular gets wrong.
  - A singular folder name such as `catalog` gives entity `Catalog` and plural `Catalogs`, so the record and its collection never share a type name.
- **`permissionSetName` tests**
  - The single set that bundles the permissions is named after the entity. For `field-notes` it is `FieldNoteManagement`.

## Relationships
Imports `deriveNames`, `isValidEntityName`, `isValidModuleName` and `permissionSetName` from `scripts/scaffold/names.ts` and tests them directly. The file has no other dependencies.

## Notes
- The `boxes` to `Boxe` case is asserted on purpose. It documents that the naive singularisation is wrong for such nouns, and that `--entity` is the workaround.
