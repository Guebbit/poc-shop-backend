---
source: tests/unit/scripts/setup/first-run.test.ts
source_sha256: 8ad52143dcde311d84b3ad3ec94ba774d2396699813f827ef3daa3940e4b1da4
context_sha256: de2f3fd3dbedac435bef9202917716305aa462137f02e3b7d06501cb2d77402f
generated_at: 2026-12-14T16:51:10.537646+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/setup/first-run.test.ts

## Purpose
Guards the promise behind `npm run setup`: a fresh clone's `.env-example`, with every placeholder that `fillableKeys` knows about filled in, must boot. That means `assertModuleConfig` must not throw under `NODE_ENV=development`. It catches drift between the example file, the setup script's fillable keys, and the modules' declared config requirements.

## Key elements
- `everyRequiredKey()` returns the names of all config fields that have a `presence` rule. It reads them from `allConfigSlices(enabledModules)`, which covers the enabled modules and the app tier. It includes keys whether or not they have a placeholder.
- `withoutEnvironmentInThisFile(everyRequiredKey())` is called at module level. It removes those variables from the environment for the whole file, so the test only sees what `.env-example` supplies.
- The single test, `boots clean under NODE_ENV=development`, does the following:
  1. Reads the repo-root `.env-example`.
  2. Runs `fillPlaceholders(example, fillableKeys())` and takes the `content` of the result.
  3. Parses that content with `dotenv`.
  4. Runs `assertModuleConfig(enabledModules, APP_CONFIG_SLICES)` inside `withEnvironmentOverrides({ ...parsed, NODE_ENV: 'development' }, ...)` and expects it not to throw.

## Relationships
- `scripts/setup/environment-file.ts` provides `fillPlaceholders`, which fills the example file.
- `scripts/setup/required-keys.ts` provides `fillableKeys`, the list of keys the setup script can fill.
- `src/kernel/module-config.ts` provides `assertModuleConfig`, the validation under test.
- `src/app/config.ts` provides `APP_CONFIG_SLICES` (app-tier slices) and `allConfigSlices`, which merges module and app slices.
- `src/modules.ts` provides `enabledModules`, the module set that is validated.
- `tests/support/environment.ts` provides `withEnvironmentOverrides` and `withoutEnvironmentInThisFile`, which scope the environment seen by the test.
- `tests/unit/scripts/ops/reencrypt.test.ts` is a related test in the same `scripts` test tree. The file itself shows no direct interaction.

## Notes
- `NODE_METRICS_TOKEN` has `minLength: 0` (it may stay unset). The header comment says this must not count as a missing key.
- The test asserts only that config validation passes. It does not check which values were generated.
- The callback passed to `withEnvironmentOverrides` returns `Promise.resolve()` after the synchronous `expect`.
- Imports mix path aliases (`@kernel`, `@tests`, `@app`) with relative paths for `src/modules` and `scripts/setup/*`.
