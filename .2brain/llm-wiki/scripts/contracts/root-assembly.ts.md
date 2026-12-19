---
source: scripts/contracts/root-assembly.ts
source_sha256: 55cc581bb7950f8f1c252e2cc96fd10ea945a037fbd975bfb2d32633fb32540c
context_sha256: fd27ef30c8e8518398faff81248a1b0743ce27e89ef53733edc714ad8eecaa0a
generated_at: 2026-12-19T10:41:17.084251+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/root-assembly.ts

## Purpose
Completes the root OpenAPI document from what modules ship on disk. `shared/contracts/openapi.root.yaml` lists only paths no module owns. This file appends every module path, missing tag and `x-tagGroups` family to it, so adding a module needs no edit outside its folder. The assembly is pure: it takes text in and returns text out, and the caller does the disk I/O and the bundling.

## Key elements
- `ModuleFragment` (interface): what one module's OpenAPI fragment declares. It has `section` (the folder name), `paths`, `tags`, optional `declaredTags` (`DeclaredTag[]`, with descriptions) and optional `tier`.
- `pathRefFor(section, urlPath)`: builds the `$ref` `../../src/modules/<section>/openapi.yaml#/paths/<escaped path>`. It escapes JSON Pointer segments, `~` first and then `/`.
- `assembleRoot(rootText, fragments)`: the main entry point. It parses the root with `yaml`'s `parseDocument`, so comments, anchors and key order survive. It then runs three steps and returns `document.toString({ lineWidth: 0, indent: 4 })`.
  - `appendModulePaths` adds a `$ref` entry per fragment path, in section order.
  - `appendMissingTags` adds tags the root doesn't list.
  - `appendTagGroups` places every tag in exactly one `x-tagGroups` family.
- `readModuleFragments(modulesRoot)`: the disk-reading side. It finds modules that ship an OpenAPI fragment via `modulesWith`, in alphabetical order. For each one it reads the fragment and returns its paths, the unique tags used by its operations, its declared tags and its tier.
- Internals:
  - `familyOfEachTag` decides which family a tag belongs to.
  - `tierOfModule` reads the tier from the module's descriptor file `tags`.
  - `FALLBACK_FAMILY` is `'Other'`.

## Relationships
- `./fragments`: supplies `readModuleFragment` (parses one module's fragment), the `DeclaredTag` type and `TAG_FAMILY_OF_TIER` (tier-to-family map).
- `../modules-on-disk`: `modulesWith` provides module discovery by folder listing.
- `../docs/module-descriptor`: `tierOfTags` derives a module's tier from its tags.
- `./openapi-bundle`: a neighbor in the dependency graph. This file doesn't import it. Its doc comment says the output is "to hand to `redocly bundle`", so the bundler is presumably the consumer.
- Tests: `root-assembly.test.ts` covers this file directly. `authorization-bundle.test.ts` and `new-module-needs-nothing.test.ts` are related checks, and the latter matches the "a new module edits nothing outside its folder" goal.

## Notes
- A path claimed twice, by two modules or by a module and the root, throws an error that names both owners. A root with no `paths` map also throws.
- Tag handling:
  - The first fragment, in section order, to declare a tag name wins, and later declarations are ignored.
  - A tag's family is its own `x-family`, if set. Otherwise it comes from the declaring module's tier via `TAG_FAMILY_OF_TIER`, then `'Other'`.
  - Tags only used by a fragment fall back to the first using module's tier family.
  - Tags already in a root group stay where they are.
- Fragment order determines output order, so `assembleRoot` relies on the caller passing fragments alphabetically. `readModuleFragments` does this.
- The file has duplicate imports from `yaml` (a second `parse as parseYaml` import alongside the first).
