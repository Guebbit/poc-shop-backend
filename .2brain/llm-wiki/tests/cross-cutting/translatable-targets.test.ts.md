---
source: tests/cross-cutting/translatable-targets.test.ts
generated_at: 2026-12-14T15:31:02.682883+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/translatable-targets.test.ts

## Purpose
A cross-cutting test that checks every `translatables` manifest entry declared by the enabled modules points at a real Mongoose collection and real fields on that collection's schema. Nothing else reads `collection`/`fieldRules` before the translation write path does, so a stale entry or renamed field would otherwise surface as a 500 on a user's first translation edit instead of as a failing test.

## Key elements
- `translatables` — result of `resolveTranslatables(enabledModules)`, the registry of translatable targets.
- `modelsByCollection` — `Map` of every registered Mongoose model, keyed by its actual `collection.name`.
- `entries` — `Object.entries(translatables)`; may be empty if no deployed module owns translatable content.
- Per-entry test, "names a collection an actual model owns" — asserts `modelsByCollection` has `target.collection`.
- Per-entry test, "names fields the collection's schema actually declares" — for each key of `target.fieldRules.shape`, asserts `schema.path(field)` is defined on the model.
- Canary test, "has an entry whenever a deployed module writes a `translatables` manifest field" — asserts the registry is non-empty exactly when at least one enabled module declares the field.

## Relationships
- `src/kernel/registry.ts` — provides `resolveTranslatables`, which builds the registry under test.
- `src/modules.ts` — provides `enabledModules`, the modules whose manifests are resolved and whose names drive the canary check.
- `tests/support/paths.ts` — provides `MODULES_ROOT` (imported as `@tests/paths`), used together with each enabled module's name to locate its `module.ts` file for the canary check.

## Notes
- The two per-entry `it.each` blocks are wrapped in `if (entries.length > 0)` because `it.each` rejects an empty table.
- The canary exists so an empty registry means "nothing translatable is deployed" rather than "the manifest stopped being read." It reads each enabled module's `<MODULES_ROOT>/<name>/module.ts` and matches the regex `/^ {4}translatables:/m` (exactly four-space indentation), so the check depends on that formatting.
- The model checks rely on models being registered in Mongoose by the time the file's top-level code runs; no model loading happens in this file beyond the imports.
