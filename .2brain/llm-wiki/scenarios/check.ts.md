---
source: scenarios/check.ts
source_sha256: e333766ed94e99664b8ae48fbea7610aae6b6a662ec54401b9db3b714ee998eb
context_sha256: d03891971b4b82156ec1f3ea545470167be0de60307c5f58b49f535d769e657b
generated_at: 2026-12-14T10:03:43.326439+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/check.ts

## Purpose
Keeps a scenario's declared guarantees (`AppModule.scenario`) equal to the subjects it actually offers, which is the id map `buildScenario` returns and `GET /__test/scenario` serves. It checks both directions. A guarantee with no row is a promise the backend can't keep. A subject no module declares is left over from a deleted module.

## Key elements
- **`declare module '@kernel/registry'` augmentation**: adds an optional `scenario?: Readonly<Record<string, readonly string[]>>` field to `AppModule`. It maps scenario name to guarantee names. Only this checker reads it, so a build without `scenarios/` has neither the field nor the guarantees. Declaring it on the module means deleting a module deletes its guarantees.
- **`ModuleFixturesAreMounted` / `moduleFixturesAreMounted`**: a compile-time check that every key of `moduleFixtures` is a `ModuleName` the build enables. A mismatch resolves to `never`, so the assignment of `true` fails to compile and TypeScript names the offending key. The constant is never read, and an eslint-disable comment covers the unused-variable rule.
- **`findUnmetGuarantees(scenarioName, subjects)`**: collects guarantees declared by `enabledModules` for that scenario, then returns one line per problem. A problem is either `<module>: <guarantee> is declared but has no row` or `<guarantee> is a subject no enabled module declares`. An empty array means the two agree. It takes `subjects` as a parameter so it can be tested against a hand-made list without seeding a database.
- **`assertScenarioGuarantees(scenarioName, subjects)`**: calls `findUnmetGuarantees` and throws one `Error` prefixed `[scenario-check] <name> guarantees not met:` that lists every problem.

## Relationships
- **`src/modules.ts`**: supplies `enabledModules` (iterated at runtime) and the `ModuleName` type (used in the compile-time check).
- **`scenarios/index.ts`**: this file imports only the type of `moduleFixtures` from it. `buildScenario` there produces the `subjects` map that gets checked. The `moduleFixtures` check lives here rather than in `index.ts` because the eslint boundaries restrict which files may import `src/modules.ts`, and `index.ts` is not among them.
- **`tests/integration/scenarios/shop.test.ts`**: calls `assertScenarioGuarantees` right after building the scenario. That test also checks the rows themselves.
- **`tests/unit/scenarios/check.test.ts`**: tests the checker, presumably against hand-made subject lists, which is why `subjects` is a parameter.

## Notes
- This is the only guard for these two failure modes, according to the module doc.
- Subject membership uses `Object.hasOwn`, so inherited properties don't count as subjects.
- Only modules in `enabledModules` are consulted, so a module not enabled in the build contributes no declared guarantees.
