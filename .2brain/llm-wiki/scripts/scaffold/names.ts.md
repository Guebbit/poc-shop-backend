---
source: scripts/scaffold/names.ts
source_sha256: 7e8f054e7f3547a797ac563d095bf3aace28048fef89b81d5804f5560ab4d1e8
context_sha256: f071907648be2f547e2ae99b19652f0a0e247f390ad54312ae25cab3fbda65d3
<<<<<<< HEAD
generated_at: 2026-12-14T10:30:09.845336+00:00
=======
generated_at: 2026-12-19T06:07:07.010939+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/names.ts

## Purpose
<<<<<<< HEAD
Derives every spelling of a new module's name (kebab, camel, Pascal, snake, plural, base path, prose words) once from the folder name, so scaffold templates never re-derive casing themselves. It also validates module and entity names and defines the permission-rule constants.

## Key elements
- `ModuleNames` (interface): the full set of spellings the templates read: `kebab`, `identifier`, `entity`, `entityCamel`, `entitySnake`, `plural`, `entityKebab`, `pluralKebab`, `pluralCamel`, `basePath`, `words`.
- `isValidModuleName(name)`: true for lower-case letters only, hyphen-separated (`/^[a-z]+(?:-[a-z]+)*$/`). Digits are deliberately refused.
- `isValidEntityName(entity)`: true for a PascalCase, letters-only name (`/^[A-Z][A-Za-z]*$/`).
- `deriveNames(kebab, entityOverride?)`: builds a `ModuleNames`. The entity is the override if given, else the naive singular of the PascalCase folder name. The plural stem comes from `pluralOf`.
- `RULE_ACTIONS`: `['read', 'create', 'update', 'delete']` (`as const`), the actions a scaffolded module's permission rules cover.
- `permissionSetName(names)`: returns `<Entity>Management`, e.g. `FieldNoteManagement`.
- Private helpers: `pascal`, `lowerFirst`, `snake`, `hyphenate`, `singular`, `pluralOf`.

## Relationships
- Neighbor files in `scripts/scaffold/` (`options.ts`, `plan.ts`, `templates-code.ts`, `templates-contract.ts`, `templates-documentation-tests.ts`) and `scripts/docs/module-registry.ts` are linked to this file in the dependency graph. Their exact usage isn't visible here. The doc comments describe the fields as read by the templates.
- `tests/unit/scripts/scaffold/names.test.ts` is the unit test for this file.

## Notes
- `singular` is naive: `-ies` becomes `-y`, a trailing `s` is dropped unless the word ends in `ss`. It is wrong for irregular nouns, which is what the `--entity` override is for.
- `pluralOf` returns the folder's PascalCase when it differs from the entity (`FieldNotes`). When the folder equals the entity (e.g. `catalog`), it appends `s` (`Catalogs`) so the entity and plural type names never collide.
- `entityOverride` is not validated here; callers are expected to use `isValidEntityName`.
- `snake` and `hyphenate` operate on PascalCase input, so a multi-word entity override must already be PascalCase.
=======
Derives every spelling of a new module's name (kebab, camel, Pascal, snake, plural, path, prose) once from the folder name, so scaffold templates never re-derive casing themselves. It also validates folder and entity names and names the module's permission set.

## Key elements
- `ModuleNames` — interface holding all derived spellings: `kebab`, `identifier`, `entity`, `entityCamel`, `entitySnake`, `plural`, `entityKebab`, `pluralKebab`, `pluralCamel`, `basePath` (`/field-notes`), `words` (`field notes`).
- `isValidModuleName(name)` — true for lower-case letters only, hyphen-separated (`/^[a-z]+(?:-[a-z]+)*$/`). Digits are refused deliberately.
- `isValidEntityName(entity)` — true for PascalCase letters only (`/^[A-Z][A-Za-z]*$/`).
- `deriveNames(kebab, entityOverride?)` — builds a `ModuleNames`. The entity is the override if given, otherwise the naive singular of the PascalCase folder name. The plural stem comes from `pluralOf`.
- `RULE_ACTIONS` — `['read', 'create', 'update', 'delete']`, the actions a scaffolded module's permission rules cover.
- `permissionSetName(names)` — returns `<Entity>Management`, e.g. `FieldNoteManagement`.
- Private helpers: `pascal`, `lowerFirst`, `snake`, `hyphenate`, `singular`, `pluralOf`.

## Relationships
The neighbors listed include the scaffold templates (`templates-code.ts`, `templates-contract.ts`, `templates-documentation-tests.ts`), `plan.ts`, `options.ts`, `scripts/docs/module-registry.ts`, and `tests/unit/scripts/scaffold/names.test.ts`. The file itself imports nothing, so these are all consumers or tests, not dependencies. Based on the file's own docs, the templates read `ModuleNames`. The unit test file is the one that covers this module.

## Notes
- `singular` is naive: `-ies` becomes `-y`, a trailing `s` is dropped unless the word ends in `ss`. It is wrong for irregular nouns, which is what the `--entity` override is for.
- `pluralOf` uses the folder's PascalCase as the plural when it differs from the entity (`FieldNotes`). If they are identical (e.g. `Catalog`), it appends `s` so the singular and plural type names never collide.
- `snake` and `hyphenate` work from the PascalCase entity, so the audit-action noun (`field_note`) and handler file names (`field-note`, `field-notes`) follow the entity or plural, not the folder.
- `deriveNames` expects an already-validated folder name. It does no validation itself.
>>>>>>> core
