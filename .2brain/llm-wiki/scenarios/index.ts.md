---
source: scenarios/index.ts
source_sha256: bce28c7bf796818c97eef46eb415945373866b6ccd188dfd9d96fc057194ef44
context_sha256: 9a563d8dc7cb4a9a3f338ad5f56d5b3a201c5d9807b390ca3e5e63e0de2e51f0
generated_at: 2026-12-14T10:05:02.896656+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/index.ts

## Purpose
The scenario registry: it collects every named, whole-database state the repo can seed (`blank` plus each generated `scenarios/<name>.scenario.ts` fixture) and exposes a single `buildScenario` entry point. Scenario files import their modules directly, never the reverse, so a production image can omit the whole `scenarios/` folder without anything under `src/` noticing.

## Key elements
- `SCENARIOS` (not exported): merges `scenarioFixtures` from `./scenarios.generated` with `blank` (`seedBlank`, no subjects). It is checked with `satisfies Record<string, Scenario>`.
- `Scenario` (internal interface): has `seed()`, which writes the starting rows into an empty database. It has an optional `drive(baseUrl)`, which exercises the app over HTTP and returns extra subjects. It has `subjects`, a map of pinned name → row id.
- `ScenarioName`: the type `keyof typeof SCENARIOS`.
- `isScenarioName(name)`: a type guard over `Object.hasOwn(SCENARIOS, name)`. Callers use it on unvalidated input (argv, request bodies) and need no `as` cast.
- `DEFAULT_SCENARIO`: the first of `shop` or `furnished` that exists in the registry, else `blank`. It is derived, so deleting a scenario file needs no edit here.
- `buildScenario(name, app?)`: seeds the scenario. If the scenario has `drive`, it then runs `drive` against a loopback server with the human challenge disabled. It resolves `{ ...subjects, ...extra }`.
- `moduleFixtures`: re-exported from `./module-fixtures`.

## Relationships
- `scenarios/apply.ts` and `scenarios/support/demo.ts` walk this registry. The file comment says neither imports a module for any other reason.
- `./blank` supplies `seedBlank`.
- `./flows/loopback` supplies `withLoopbackServer`, which serves the Express app for `drive`.
- `./support/no-human-challenge` supplies `withoutHumanChallenge`, which wraps the driven flows.
- `@scenarios/seed` supplies the `SeedOutcome` type.
- `./module-fixtures` is re-exported here. `scenarios/check.ts` holds a compile-time twin of the module registry that rejects a `moduleFixtures` entry whose name `enabledModules` lacks.
- `docs/reference/data.md` is a related documentation neighbor.
- The integration and unit tests listed as neighbors (`furnished.test.ts`, `shop.test.ts`, `access.test.ts`, `default-scenario.test.ts`) exercise the registry and its default.

## Notes
- `buildScenario` assumes an empty database. The caller owns emptying it.
- It throws synchronously, not as a rejected promise, if the scenario has `drive` and no `app` was passed. Scenarios without `drive`, such as `blank`, need no app.
- This file cannot check the `moduleFixtures` / `enabledModules` match itself. Per the file comment, only `apply.ts`, `run-server.ts` and `check.ts` may reach `src/modules.ts` (ESLint boundaries).
- Any history backdating must happen inside the scenario's `drive`, before it resolves.
