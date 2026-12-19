---
source: scripts/contracts/root-assembly.ts
<<<<<<< HEAD
generated_at: 2026-12-15T05:58:14.546928+00:00
=======
generated_at: 2026-12-19T06:04:22.804212+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/root-assembly.ts

## Purpose
<<<<<<< HEAD
Completes the root OpenAPI document from what the modules ship. `shared/contracts/openapi.root.yaml` lists only paths no module owns. This file appends a `$ref` for every module path, declares missing tags, and builds `x-tagGroups`. As a result, adding a module needs no edits outside its folder. The assembly is pure: it takes the root's text and the fragment data and returns YAML text to bundle. The caller handles disk I/O.

## Key elements
- `ModuleFragment` (interface): what one module's `openapi.yaml` declares. It has `section` (folder name), `paths`, `tags`, optional `declaredTags` (tags the fragment describes itself), and optional `tier` (from `module.yaml`).
- `pathRefFor(section, urlPath)`: builds the `../../src/modules/<section>/openapi.yaml#/paths/<pointer>` `$ref`. The URL path is JSON-Pointer escaped (`~` becomes `~0`, `/` becomes `~1`).
- `assembleRoot(rootText, fragments)`: the main entry point. It parses the root with `yaml`'s `parseDocument`, so comments, anchors and key order are preserved. It then runs three steps and serialises with `lineWidth: 0, indent: 4`. It throws if the root has no `paths` map or a path has two owners.
  - `appendModulePaths`: adds a `$ref` entry per fragment path, in section order. It throws if two modules, or a module and the root, claim the same URL.
  - `appendMissingTags`: adds tags the root doesn't already list. A tag uses the first declaring fragment's description when one declares it, and is a bare `{ name }` otherwise.
  - `appendTagGroups`: puts every tag in exactly one `x-tagGroups` family, so renderers such as Redoc and Scalar show families. Tags the root already placed stay where they are. New families are appended in the order they are first met.
- `familyOfEachTag` (internal): picks each tag's family. The first module that declares the tag decides, using the tag's `x-family` or else the family for that module's tier. Failing that, the first module that uses the tag decides. The final fallback is `'Other'`.
- `readModuleFragments(modulesRoot)`: reads the disk. For each module that has an `openapi.yaml`, it returns a `ModuleFragment` with its paths, the unique tags used by its operations, its declared tags, and its tier. Results are alphabetical.
- `tierOfModule` (internal): reads `module.yaml`'s `tags` and returns the tier via `tierOfTags`. It returns `undefined` if the file or tier is missing.

## Relationships
- `scripts/contracts/fragments.ts`: supplies `readModuleFragment` (the per-module parse), `TAG_FAMILY_OF_TIER` (tier to family map) and the `DeclaredTag` type.
- `scripts/modules-on-disk.ts`: `modulesWith(modulesRoot, 'openapi.yaml')` provides folder-listing module discovery.
- `scripts/docs/module-descriptor.ts`: `tierOfTags` derives a module's tier from its `module.yaml` tags.
- `scripts/contracts/openapi-bundle.ts` is a neighbor in the graph. Per the doc comment, the text this file returns is what gets handed to `redocly bundle`. This file does not import it.
- Tests: `root-assembly.test.ts` covers this file directly. `authorization-bundle.test.ts` and `new-module-needs-nothing.test.ts` are related tests that exercise the contract assembly and the "a new module edits nothing outside its folder" guarantee.

## Notes
- Module paths are appended after the root's own paths. The order of module paths follows the order of `fragments`, which `readModuleFragments` makes alphabetical.
- A tag the root already lists, or already placed in a group, is never moved or redeclared.
- If several fragments declare the same tag, the first in section order wins and later declarations are ignored.
- `readModuleFragments` is the only function here that touches the disk. `assembleRoot` is pure.
- The file imports `yaml` in two separate statements (the `parseDocument` set and `parse as parseYaml`).
=======
Completes the root OpenAPI document from what modules ship on disk. `shared/contracts/openapi.root.yaml` lists only paths no module owns. This file appends every module path, the missing tags and the `x-tagGroups` families to it. This is what lets a new module join the contract without any edit outside its own folder. The assembly is pure: it takes text in and returns text out, and the caller owns the disk.

## Key elements
- `ModuleFragment` (interface): what one module's `openapi.yaml` declares that the root needs. It holds `section` (the folder name), `paths`, the `tags` its operations use, optional `declaredTags` (with descriptions) and an optional `tier`.
- `pathRefFor(section, urlPath)`: builds the `$ref` string `../../src/modules/<section>/openapi.yaml#/paths/<escaped path>`. It escapes JSON Pointer segments (`~` becomes `~0`, then `/` becomes `~1`).
- `assembleRoot(rootText, fragments)`: the main function. It parses the root with `yaml`'s `parseDocument`, so comments and key order survive. It then runs three steps and serialises with `lineWidth: 0, indent: 4`. It throws if the root has no `paths` map or if a path has two owners.
  - `appendModulePaths` adds a `$ref` entry per fragment path, in section order. It throws if a URL is claimed twice, either by two modules or by a module and the root.
  - `appendMissingTags` adds tags the root doesn't list. A tag gets the first declaring fragment's description, or a bare `{ name }` if it is only used.
  - `appendTagGroups` puts every tag in exactly one `x-tagGroups` family. It uses `familyOfEachTag` to choose the family.
- `familyOfEachTag` (internal): the first module to declare a tag decides its family. That is the tag's `x-family`, or the family mapped from the module's tier through `TAG_FAMILY_OF_TIER`. Otherwise the first module whose operations use the tag decides. The fallback family is `Other`.
- `readModuleFragments(modulesRoot)`: reads every module that ships an `openapi.yaml`, alphabetically. For each it builds a `ModuleFragment` from the parsed fragment and the module's tier.
- `tierOfModule` (internal): reads the string tags from a module's `module.yaml` and derives the tier with `tierOfTags`. It returns `undefined` if the file is missing.

## Relationships
- `./fragments` supplies `readModuleFragment` (parses a module's fragment), `TAG_FAMILY_OF_TIER` (maps tier to tag family) and the `DeclaredTag` type.
- `../modules-on-disk` supplies `modulesWith(modulesRoot, 'openapi.yaml')`, the folder-listing rule that decides which modules are in the contract.
- `../docs/module-descriptor` supplies `tierOfTags`, which turns a module's tags into a tier.
- `./openapi-bundle` is a graph neighbor. It is not imported here. The returned text is meant for `redocly bundle`, which the bundler runs.
- Tests: `root-assembly.test.ts` covers this file directly. `authorization-bundle.test.ts` and `new-module-needs-nothing.test.ts` are related neighbors. The latter checks the "adding a module edits nothing outside its folder" goal.

## Notes
- `assembleRoot` only edits the document it parses. It does no file I/O. Only `readModuleFragments` and `tierOfModule` touch the disk.
- Path order is the root's own paths first, then module paths in the order of `fragments`.
- Tags the root already lists, or already places in a group, keep their place. A tag declared by a later fragment with a name already seen is ignored.
- `yaml` is imported twice, once for the Document API and once as `parseYaml` for reading module tags.
>>>>>>> core
