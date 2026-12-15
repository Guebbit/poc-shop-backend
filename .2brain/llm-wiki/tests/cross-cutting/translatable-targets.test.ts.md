---
source: tests/cross-cutting/translatable-targets.test.ts
source_sha256: 06feee418ab60a9c9e0fcdcdddf9955a026b3a8264186c716d7472d9bc9c0e3a
context_sha256: 2c8db1c9fd8a62a0dff4cab9d8cdacb676dc474883dc6b6e58ddbbdf27c0d2e8
generated_at: 2026-12-15T06:38:52.042331+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/translatable-targets.test.ts

## Purpose
A Jest/Vitest-style cross-cutting test that checks every entry in the `translatables` registry points at a real Mongoose collection and real schema fields. Nothing else reads `collection`/`fieldRules` before a translation write, so a typo or renamed field would otherwise only appear as a 500 on someone's first translation edit.

## Key elements
- `translatables`: the result of `resolveTranslatables(enabledModules)`, a map of entity type to target.
- `modelsByCollection`: a `Map` of every registered Mongoose model, keyed by its real collection name (`model.collection.name`).
- `entries`: `Object.entries(translatables)`, which may be empty.
- Per-entry test, "names a collection an actual model owns": asserts `target.collection` exists in `modelsByCollection`.
- Per-entry test, "names fields the collection's schema actually declares": for each key in `target.fieldRules.shape`, asserts `schema.path(field)` is defined on the model.
- Canary test, "has an entry whenever a deployed module writes a `translatables` manifest field": reads each enabled module's own module file from disk and matches `/^ {4}translatables:/m`. It then asserts that the registry is non-empty exactly when at least one module declares the field.

## Relationships
- `src/kernel/registry.ts`: supplies `resolveTranslatables`, which builds the registry under test.
- `src/modules.ts`: supplies `enabledModules`, the modules whose targets are resolved and whose module files are scanned.
- `tests/support/paths.ts`: imported as `@tests/paths`; supplies `MODULES_ROOT`, used to locate each enabled module's file under `MODULES_ROOT/<name>/`.

## Notes
- The two `it.each` checks are registered only when `entries.length > 0`, because `it.each` rejects an empty table.
- The canary test guards against the empty case. An empty registry must mean no translatable content is deployed, not that the manifest stopped being read.
- The canary detects the field with a regex that expects exactly four spaces of indentation, so a differently formatted `translatables:` declaration would not be counted.
- The `modelsByCollection` map is built from `mongoose.modelNames()` at import time, so it only covers models already registered by then. The test file has no explicit model imports, so registration presumably happens as a side effect of importing `enabledModules`.
