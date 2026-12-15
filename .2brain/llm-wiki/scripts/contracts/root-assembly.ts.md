---
source: scripts/contracts/root-assembly.ts
generated_at: 2026-12-15T05:58:14.546928+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/contracts/root-assembly.ts

## Purpose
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
