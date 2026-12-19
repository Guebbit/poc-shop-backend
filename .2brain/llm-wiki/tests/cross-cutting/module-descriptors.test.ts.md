---
source: tests/cross-cutting/module-descriptors.test.ts
generated_at: 2026-12-19T12:32:56.829209+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/module-descriptors.test.ts

## Purpose
A cross-cutting test that checks every module's `module.yaml` descriptor only lists real modules in its `dependsOn`. Other descriptor hygiene checks (presence, strict schema) are not tested here. Per the file's header comment, they fail `npm run check:contracts` through the module-graph step.

## Key elements
- `moduleNames`: the sorted names of all directories under `MODULES_ROOT`. They are read from disk with `readdirSync`, not from the module registry. A descriptor is required whether or not the module is enabled.
- `describe.each(moduleNames)('%s/module.yaml', ...)`: generates one suite per module, titled with the module name followed by `/module.yaml`.
- `'names only real modules'`: reads the `module.yaml` in each module's folder under `MODULES_ROOT` with `readModuleDescriptor`. It then asserts that each `dependsOn` entry is in `moduleNames`.

## Relationships
- `scripts/docs/module-descriptor.ts`: provides `readModuleDescriptor`, which parses a descriptor file and returns an object with `dependsOn`.
- `tests/support/paths.ts`: provides `MODULES_ROOT` (imported through the `@tests/paths` alias), the directory scanned for modules.

## Notes
- Every directory directly under `MODULES_ROOT` is treated as a module. If a directory has no `module.yaml`, the read in that module's test fails, so the failure is reported under that module's suite.
- `describe`, `it` and `expect` are used as globals, with no imports.
