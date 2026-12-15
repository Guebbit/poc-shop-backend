---
source: tests/unit/scripts/modules/new-module-needs-nothing.test.ts
source_sha256: a4a9ba6a6aa3bdd9cc9a89db84a02518c14f668f2a228a6fb00edd3efc65fb8f
context_sha256: 81d9041bd33166c3634c97bc1916594274ce024c03b50285240e14f050bd38bc
generated_at: 2026-12-14T16:46:07.427221+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/modules/new-module-needs-nothing.test.ts

## Purpose
Asserts the "genericity claim": adding a module requires only a module folder, with no hand edits to registries, root contracts, or test tables. It builds a throwaway `widgets` module (alongside an existing `feedback` one) in a temp directory and checks that each build/docs script that reads a module tree picks it up automatically.

## Key elements
- `scratch` / `modulesRoot()` – path of the temp repo root created in `beforeAll` and its `src/modules` folder.
- `write(relative, content)` – helper that writes a file into the scratch tree, creating parent folders.
- `beforeAll` / `afterAll` – create the scratch tree (module YAML files for `feedback` and `widgets`, a probes file for `widgets`, and two docs pages for `widgets`) and remove it afterwards. No registry, root edit, or test table is written.
- `describe('a module folder alone is enough')` with five cases:
  - **Descriptor:** `readAllModuleDescriptors` returns `feedback` and `widgets`.
  - **Root contract:** `assembleRoot` with `readModuleFragments` adds `/widgets` and `/widgets/{id}` paths, a `Widgets` tag, and an `x-tagGroups` entry. The real `shared/contracts/openapi.root.yaml` is used as the base, and no `shared` folder appears in the scratch tree.
  - **Client collections:** `modulesDeclaringProbes` returns `['widgets']`.
  - **Docs index and sidebar:** `readCatalog`, `renderModuleList` and `moduleSidebar` list `widgets` with its description and deeper page, and the sidebar groups are `Overview`, `Core`, `Demo shop`.
  - **Router guard:** `routedModulesOf` includes `widgets`, which has mounts, and excludes the `headless` module, which has none. This case uses a virtual registry.

## Relationships
- `scripts/docs/module-descriptor.ts` – supplies `readAllModuleDescriptors`.
- `scripts/contracts/root-assembly.ts` – supplies `assembleRoot` and `readModuleFragments`.
- `scripts/contracts/client-collections-bundle.ts` – supplies `modulesDeclaringProbes`.
- `scripts/docs/module-catalog.ts` – supplies `readCatalog`, `renderModuleList` and `moduleSidebar`.
- `scripts/modules-on-disk.ts` – supplies `REPO_ROOT`, used to find the real root OpenAPI file.
- `tests/support/routes.ts` – supplies `routedModulesOf` (imported as `@tests/routes`).

## Notes
- Only code that reads a module tree runs against the scratch tree. Code that reads the registry gets a virtual registry. For a real module, the repo's own guard tests are what would fail.
- The file's string literals that look like documentation paths are checker inputs, not citations (see the `citation-fixture` header comment).
