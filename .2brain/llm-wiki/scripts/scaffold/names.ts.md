---
source: scripts/scaffold/names.ts
source_sha256: 7e8f054e7f3547a797ac563d095bf3aace28048fef89b81d5804f5560ab4d1e8
context_sha256: f071907648be2f547e2ae99b19652f0a0e247f390ad54312ae25cab3fbda65d3
generated_at: 2026-12-14T10:30:09.845336+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/scaffold/names.ts

## Purpose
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
