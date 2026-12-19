---
source: tests/cross-cutting/module-descriptors.test.ts
<<<<<<< HEAD
generated_at: 2026-12-15T06:38:12.211927+00:00
=======
generated_at: 2026-12-19T06:29:23.950749+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/module-descriptors.test.ts

## Purpose
<<<<<<< HEAD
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
=======
A cross-cutting test that checks every module descriptor's `dependsOn` list names only modules that actually exist. Other descriptor hygiene checks (descriptor present, strict schema) are not done here. Per the file's header comment, they fail `npm run check:contracts` through the module-graph step.

## Key elements
- `moduleNames`: the sorted names of all directories directly under `MODULES_ROOT`. It is read from disk with `readdirSync`, not from the module registry, so a descriptor is required whether or not the module is enabled.
- `describe.each(moduleNames)`: creates one suite per module, titled with the module name followed by `/module.yaml`.
- `it('names only real modules')`: reads `<MODULES_ROOT>/<name>/module.yaml` with `readModuleDescriptor`, then asserts each `dependsOn` entry is in `moduleNames`.

## Relationships
- `scripts/docs/module-descriptor.ts`: supplies `readModuleDescriptor`, which parses each descriptor file and returns an object with `dependsOn`.
- `tests/support/paths.ts`: supplies `MODULES_ROOT` through the `@tests/paths` alias. The test uses it to enumerate module folders and to build descriptor paths.

## Notes
- A module folder with no readable or valid `module.yaml` makes `readModuleDescriptor` fail for that module's test. This file does not check that case explicitly.
- Any directory under `MODULES_ROOT` counts as a module, so a stray directory there also needs a descriptor.
- Test globals (`describe`, `it`, `expect`) are not imported, so they come from the test runner's globals.
>>>>>>> core
