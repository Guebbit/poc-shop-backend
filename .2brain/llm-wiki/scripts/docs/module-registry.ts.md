---
source: scripts/docs/module-registry.ts
generated_at: 2026-12-15T05:58:24.739227+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/docs/module-registry.ts

## Purpose
Generates the text of `src/modules.ts`, the single module registry. The registry comes from the folders under `src/modules/` that contain a `module.ts`, so adding a module means adding a folder and removing one means deleting it. No hand-maintained list names any module.

## Key elements
- **`renderModuleRegistry(names)`** is a pure function. It takes alphabetical module folder names and returns the full file text:
  - a "GENERATED … do not edit" header comment;
  - `import type { AppModule } from '@kernel/registry'`;
  - one default import per module, `import <identifier> from './modules/<name>/module'`;
  - `export const enabledModules: AppModule[]`, listing those identifiers;
  - `export type ModuleName`, a union of the module name string literals, or `never` when there are none.
- **`moduleRegistryFor(modulesRoot)`** takes a `src/modules` directory (the real one or a scratch copy). It calls `modulesWith(modulesRoot, 'module.ts')` and passes the result to `renderModuleRegistry`.

## Relationships
- **`../modules-on-disk`**: supplies `modulesWith`, which finds the folders that carry a `module.ts`.
- **`../scaffold/names`**: supplies `deriveNames(name).identifier`, which gives the import identifier for each module name.
- **`generate-module-registry.ts`**: a sibling script, presumably the one that writes the generated file. The header says it is produced by `npm run regenerate`.
- **`tests/unit/scripts/docs/module-registry.test.ts`**: the unit test for this module.

## Notes
- The order is alphabetical on purpose. Ordering by `dependsOn` could change which of two modules mounted on the same base path answers first.
- The file ends up with an empty `enabledModules` array and a `ModuleName` of `never` when there are no modules.
- `ModuleName` lets module tables key on it instead of `string`, so naming a module the build doesn't mount is a compile error.
- This file only renders text. It doesn't write anything to disk.
- Design background is in the module header's `@see` reference, which points to a section on the one module registry.
