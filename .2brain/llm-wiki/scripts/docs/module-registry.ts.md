---
source: scripts/docs/module-registry.ts
generated_at: 2026-12-14T10:24:01.325155+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/module-registry.ts

## Purpose
Generates the text of `src/modules.ts`, the single module registry, from the folder names under `src/modules/` rather than from a hand-maintained list. Adding a module is adding a folder, and removing one is deleting it. Nothing else names a module.

## Key elements
- `renderModuleRegistry(names)`: a pure function that takes alphabetical module folder names and returns the full file text. The output has:
  - a "GENERATED … do not edit" header;
  - an `import type { AppModule }` from `@kernel/registry`;
  - one default import per module, from `./modules/<name>/module`, with the identifier from `deriveNames(name).identifier`;
  - `export const enabledModules: AppModule[]`, listing those identifiers;
  - `export type ModuleName`, a union of the module name string literals, or `never` when there are none.
- `moduleRegistryFor(modulesRoot)`: given a `src/modules` directory (the real one or a scratch copy), finds the module folders that contain a `module.ts` and passes them to `renderModuleRegistry`.

## Relationships
- `scripts/modules-on-disk.ts`: `modulesWith(modulesRoot, 'module.ts')` supplies the folder names.
- `scripts/scaffold/names.ts`: `deriveNames(name).identifier` produces each import's identifier.
- `scripts/docs/generate-module-registry.ts`: the neighbor that presumably writes this output to disk. It is not shown here.
- `tests/unit/scripts/docs/module-registry.test.ts`: the unit tests for this file.

## Notes
- The order is alphabetical on purpose. Ordering by `dependsOn` would decide which of two modules mounted on the same base path answers first.
- The generated header names `npm run regenerate` as the way to refresh the file.
- With zero modules, `enabledModules` is an empty array and `ModuleName` is `never`.
- The file's header comment points to a design doc on the module registry under `docs/build/`.
