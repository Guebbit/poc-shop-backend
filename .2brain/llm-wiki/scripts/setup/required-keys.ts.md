---
source: scripts/setup/required-keys.ts
source_sha256: 8230f2ba05b4b48b0ad4c8eac87ce72c6f9a176f877f253343e49bed87f410d9
context_sha256: 0f0a4292e34a0cba27b6c975fe9e6a6fca1983fbb4aeea1eae8e4529b9265ae2
generated_at: 2026-12-14T10:32:39.683173+00:00
model: claude-code:claude-sonnet-5-5
---

# scripts/setup/required-keys.ts

## Purpose
Computes the list of environment variables that `npm run setup` is allowed to fill in. It reads the boot gate's own config definitions instead of keeping a separate list, so a new module's secret is picked up automatically (the same reason `assertModuleConfig` merges module-declared and app-level slices).

## Key elements
- `FillableKey` (interface): `{ key, placeholder }`. `key` is the env var name. `placeholder` is the exact text in `.env` that marks the variable as unset.
- `fillableKeys()`: iterates `allConfigSlices(enabledModules)` and each slice's `fields`. It keeps every field whose `presence` rule has a `placeholder`, de-duplicated by name in a `Map`. It returns an array of `FillableKey`.

## Relationships
- `src/app/config.ts`: supplies `allConfigSlices`, which yields the app-tier and module config slices.
- `src/modules.ts`: supplies `enabledModules`, so only enabled modules contribute keys.
- `scripts/setup/environment-file.ts` and `scripts/setup/index.ts`: neighbors in the setup flow. Neither is visible in this file, so how they consume `fillableKeys` is not shown here.
- Tests: `tests/unit/scripts/setup/required-keys.test.ts` (direct), `tests/unit/scripts/setup/first-run.test.ts`, and `tests/unit/scripts/ops/reencrypt.test.ts`.

## Notes
- Fields with no `placeholder` (e.g. `NODE_URL`, `NODE_CORS_ORIGIN`) are deliberately excluded. They name no wrong value to replace, only a missing one, and stay the operator's decision.
- If two slices declare the same field name, the later placeholder overwrites the earlier one in the `Map`.
