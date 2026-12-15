---
source: tests/cross-cutting/module-descriptors.test.ts
generated_at: 2026-12-14T15:26:24.675214+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/module-descriptors.test.ts

## Purpose
A cross-cutting test that checks every module's descriptor file only lists real modules in its `dependsOn`. Other descriptor hygiene (presence, strict schema) is not tested here. Those checks fail `npm run check` through the module-graph step.

## Key elements
- `moduleNames`: a sorted list of every directory under `MODULES_ROOT`, read straight from disk with `readdirSync`. It does not use the module registry, because a descriptor is required whether or not the module is enabled.
- `describe.each(moduleNames)`: generates one suite per module, titled with the module name followed by `/module.yaml`.
- `'names only real modules'` test: reads the `module.yaml` inside each module's folder with `readModuleDescriptor`. It then asserts that each `dependsOn` entry is contained in `moduleNames`.

## Relationships
- `scripts/docs/module-descriptor.ts`: provides `readModuleDescriptor`, which parses each descriptor and returns the `dependsOn` list the test checks.
- `tests/support/paths.ts`: provides `MODULES_ROOT` (imported via the `@tests/paths` alias), the directory scanned for module folders and descriptors.

## Notes
- Every directory under `MODULES_ROOT` counts as a module. A directory with no descriptor makes `readModuleDescriptor` run against a missing file, and this test does not say how that is handled.
- `describe`, `it` and `expect` are used as globals and are not imported.
