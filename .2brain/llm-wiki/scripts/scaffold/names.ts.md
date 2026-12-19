---
source: scripts/scaffold/names.ts
source_sha256: 7e8f054e7f3547a797ac563d095bf3aace28048fef89b81d5804f5560ab4d1e8
context_sha256: f071907648be2f547e2ae99b19652f0a0e247f390ad54312ae25cab3fbda65d3
generated_at: 2026-12-19T10:44:36.574021+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/names.ts

## Purpose
Derives every spelling of a new module's name (kebab, camel, Pascal, snake, plural, path, prose) once from the folder name, so scaffold templates never re-derive casing themselves. It also provides name validation and the permission-set name and actions used by scaffolded modules.

## Key elements
- `ModuleNames` — interface of all derived spellings: `kebab`, `identifier`, `entity`, `entityCamel`, `entitySnake`, `plural`, `entityKebab`, `pluralKebab`, `pluralCamel`, `basePath`, `words`.
- `deriveNames(kebab, entityOverride?)` — builds a `ModuleNames` from a validated folder name. The entity is `entityOverride` or a naive singular of the PascalCase folder name.
- `isValidModuleName(name)` — true for lower-case letters only, hyphen-separated (`/^[a-z]+(?:-[a-z]+)*$/`). Digits are refused on purpose.
- `isValidEntityName(entity)` — true for PascalCase letters only (`/^[A-Z][A-Za-z]*$/`).
- `RULE_ACTIONS` — `['read', 'create', 'update', 'delete']` (`as const`), the actions a scaffolded module's permission rules cover.
- `permissionSetName(names)` — returns `<Entity>Management`, e.g. `FieldNoteManagement`.
- Private helpers: `pascal`, `lowerFirst`, `snake`, `hyphenate`, `singular`, `pluralOf`.

## Relationships
The listed neighbors are not shown in this file's content, which imports nothing. Its exports are the shared naming layer for the scaffold code. The template files (`templates-code.ts`, `templates-contract.ts`, `templates-documentation-tests.ts`) and the scaffold `options.ts` and `plan.ts` are its likely consumers. `tests/unit/scripts/scaffold/names.test.ts` is its unit test. `scripts/docs/module-registry.ts` is related through the dependency graph, but this file shows no direct interaction with it.

## Notes
- `singular` turns `-ies` into `-y`, leaves words ending in `ss` alone, and otherwise drops a trailing `s`. It is wrong for irregular nouns, which is what the `--entity` override is for.
- `pluralOf` uses the folder's PascalCase as the plural when it differs from the entity (`FieldNotes`). If the two are equal, it appends `s` to the entity (`Catalog` becomes `Catalogs`), so the plural and entity type names never collide.
- `entityKebab` and `pluralKebab` are derived from the entity and plural, not from the folder name. With an entity override they can differ from `kebab`.
- `basePath` is always `/${kebab}`, and `words` is the folder name with hyphens replaced by spaces.
