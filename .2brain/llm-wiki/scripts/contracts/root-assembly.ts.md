---
source: scripts/contracts/root-assembly.ts
generated_at: 2026-12-14T10:20:15.201083+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/root-assembly.ts

## Purpose
Completes the root OpenAPI document from what modules ship on disk. `shared/contracts/openapi.root.yaml` lists only paths no module owns. This file appends a `$ref` for every module path, declares missing tags, and builds `x-tagGroups`. Adding a module therefore edits nothing outside its own folder. The assembly is pure (text in, text out); the caller handles disk I/O and bundling.

## Key elements
- `ModuleFragment` (interface): what one module's `openapi.yaml` declares: `section`, `paths`, `tags`, and optionally `declaredTags` and `tier`.
- `pathRefFor(section, urlPath)`: builds `../../src/modules/<section>/openapi.yaml#/paths/<escaped path>`. The path is JSON-Pointer-escaped (`~` to `~0`, then `/` to `~1`).
- `assembleRoot(rootText, fragments)`: parses the root with `yaml`'s `parseDocument`, so comments and key order survive. It then runs three steps and returns the YAML with `lineWidth: 0, indent: 4`.
  - `appendModulePaths` adds a `$ref` per fragment path, in the order fragments are given.
  - `appendMissingTags` adds tags the root doesn't list yet. It uses the fragment's own description when it declares the tag, and a bare `{ name }` otherwise.
  - `appendTagGroups` puts every tag in exactly one `x-tagGroups` family.
- `readModuleFragments(modulesRoot)`: discovers modules that have an `openapi.yaml` via `modulesWith`, reads each fragment, and returns `ModuleFragment[]`. Paths and operation tags come from the fragment, and the tier comes from `module.yaml`.
- `tierOfModule` (internal): reads `tags` from a module's `module.yaml` and resolves the tier with `tierOfTags`. It returns `undefined` if the file is missing.
- `familyOfEachTag` (internal): decides the family of each tag. The first module that declares the tag wins, then the first module that uses it. The family is the tag's `x-family`, else the module tier mapped through `TAG_FAMILY_OF_TIER`, else `'Other'`.

## Relationships
- `scripts/contracts/fragments.ts`: supplies `readModuleFragment` (parses one module's fragment), `TAG_FAMILY_OF_TIER`, and the `DeclaredTag` type.
- `scripts/modules-on-disk.ts`: `modulesWith(modulesRoot, 'openapi.yaml')` lists the module folders, alphabetically.
- `scripts/docs/module-descriptor.ts`: `tierOfTags` derives a module's tier from its tags.
- `scripts/contracts/openapi-bundle.ts`: a graph neighbor. The assembled text is meant for `redocly bundle`, but this file does not import it.
- Tests: `tests/unit/scripts/contracts/root-assembly.test.ts` covers this file directly. `tests/unit/scripts/contracts/authorization-bundle.test.ts` and `tests/unit/scripts/modules/new-module-needs-nothing.test.ts` are related neighbors.

## Notes
- Only `readModuleFragments` and `tierOfModule` touch the filesystem. `assembleRoot` is pure.
- A path claimed by two owners (two modules, or a module and the root) throws `[openapi] path ... is claimed by ...`. A root with no `paths` map also throws.
- Tags the root already lists, or already places in a group, keep their position. When several fragments declare the same tag, only the first declaration (in section order) is used.
- Fragment order determines path order, so callers should pass fragments alphabetically, as `readModuleFragments` does.
- New `x-tagGroups` families are appended in the order they are first met.
