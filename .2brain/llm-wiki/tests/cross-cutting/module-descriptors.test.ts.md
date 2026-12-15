---
source: tests/cross-cutting/module-descriptors.test.ts
generated_at: 2026-12-15T06:38:12.211927+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/module-descriptors.test.ts

## Purpose
A cross-cutting test that checks every module's descriptor file only lists real modules in its `dependsOn`. Other descriptor hygiene checks (the file exists, strict schema) are not done here. They fail `npm run check` through the module-graph step.

## Key elements
- `moduleNames`: a sorted list of every directory directly under `MODULES_ROOT`. It is read from disk, not from the module registry. A descriptor is required whether or not the module is enabled.
- `describe.each(moduleNames)('%s/module.yaml', ...)`: generates one suite per module, titled with the module name followed by `/module.yaml`.
- `'names only real modules'` test: reads the `module.yaml` in each module folder (`MODULES_ROOT/<name>/module.yaml`) with `readModuleDescriptor`. It then asserts that each entry in `dependsOn` is in `moduleNames`.

## Relationships
- `scripts/docs/module-descriptor.ts`: provides `readModuleDescriptor`, which parses each descriptor and returns its `dependsOn`.
- `tests/support/paths.ts`: provides `MODULES_ROOT` (imported via the `@tests/paths` alias). This is the directory scanned for modules and where each module's descriptor is located.

## Notes
- Any directory under `MODULES_ROOT` counts as a module, and a missing descriptor in one would make the read fail.
- The test uses globals (`describe`, `it`, `expect`) with no import, so it relies on the test runner providing them.
