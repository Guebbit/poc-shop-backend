---
source: scenarios/index.ts
source_sha256: bce28c7bf796818c97eef46eb415945373866b6ccd188dfd9d96fc057194ef44
context_sha256: df074688cc592417c7431a472417a00abcb662412842579c42b61c2875fa6d1c
generated_at: 2026-12-19T10:34:53.219137+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/index.ts

## Purpose
The scenario registry. It collects every named, whole-database state the repo can seed: `blank`, plus each `scenarios/<name>.scenario.ts` file via `./scenarios.generated`. It also provides one entry point, `buildScenario`, that seeds a scenario and then runs its history. Files in this folder import module code directly and never the reverse, so a production image can omit the folder without affecting `src/`.

## Key elements
- `Scenario` (internal interface): has three members.
  - `seed()` writes the starting rows and assumes an empty database.
  - `drive?(baseUrl)` runs the app against a listening base URL and resolves extra subjects. It is optional.
  - `subjects` maps names to the row ids that `seed` pinned.
- `SCENARIOS` (internal): holds `scenarioFixtures` from `./scenarios.generated` plus `blank`, which uses `seedBlank` and has no subjects. It is checked with `satisfies Record<string, Scenario>`.
- `ScenarioName`: type equal to `keyof typeof SCENARIOS`.
- `isScenarioName(name)`: type guard built on `Object.hasOwn`. It narrows the string to `ScenarioName`, so callers need no cast.
- `DEFAULT_SCENARIO`: the first of `shop` or `furnished` that exists in the registry, otherwise `blank`. It is derived, so deleting a scenario file needs no edit here.
- `buildScenario(name, app?)`: runs `seed()`, then runs `drive` if the scenario has one. It resolves `{ ...subjects, ...extra }`.
  - It throws synchronously if the scenario has a `drive` and no `app` was passed.
  - `drive` runs inside `withoutHumanChallenge(() => withLoopbackServer(app, drive))`.
- `moduleFixtures`: re-exported from `./module-fixtures`.

## Relationships
- `scenarios/apply.ts` and `scenarios/support/demo.ts` walk this registry. The header names them as the consumers, and neither imports a module for any other reason.
- `scenarios/blank.ts` supplies `seedBlank`.
- `scenarios/flows/loopback.ts` supplies `withLoopbackServer`, the throwaway listener that `drive` runs against.
- `scenarios/support/no-human-challenge.ts` supplies `withoutHumanChallenge`, which turns the human-challenge provider off while flows run.
- `scenarios/seed.ts` supplies the `SeedOutcome` type returned by `seed`.
- `scenarios/module-fixtures.ts` is re-exported as `moduleFixtures`.
- `scenarios/check.ts` holds a compile-time twin of the module registry. It rejects a `moduleFixtures` entry whose name `enabledModules` lacks. This file cannot do that check itself.
- The tests `tests/unit/scenarios/default-scenario.test.ts`, `tests/integration/scenarios/furnished.test.ts`, `tests/integration/scenarios/shop.test.ts` and `tests/integration/access.test.ts` are related in the dependency graph. The file content does not show how they use it.

## Notes
- ESLint boundaries let only `apply.ts`, `run-server.ts` and `check.ts` reach `src/modules.ts`. That is why this file does not validate module names.
- `seed` assumes an empty database, and the caller must empty it first.
- A scenario that backdates its data does so inside `drive`, before `drive` resolves.
- `app` is optional only for scenarios without `drive`, such as `blank`.
- `buildScenario` is not an `async` function, so the missing-app error is thrown synchronously and is not returned as a rejected promise.
