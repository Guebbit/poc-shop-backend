---
source: tests/unit/scripts/scaffold/scenario-registry.test.ts
generated_at: 2026-12-19T12:50:44.865250+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/scaffold/scenario-registry.test.ts

## Purpose
Jest unit tests for `scripts/scaffold/scenario-registry.ts`, which generates registry files by scanning a `scenarios/` folder tree. The tests build a throwaway checkout in a temp directory, render the registries from it, and check the generated text. They also cover the write and stale-check flow.

## Key elements
- `identity`: a stand-in formatter that returns content unchanged. The comment says Prettier can't load under Jest, so output is compared as generated.
- `root`, `write(relative, content?)`: the temp checkout path, and a helper that writes a file under it and creates parent folders.
- `rendered(file)`: calls `renderScenarioRegistries(root, identity)` and returns the content for one registry file, or `''` if it isn't found.
- `beforeEach` / `afterEach`: seed the temp tree and delete it afterwards. The seed contains these files under the temp root:
  - `scenarios/products.ts` and `scenarios/api-keys.ts`, which export `moduleFixture`.
  - `scenarios/accounts.ts`, which has no `moduleFixture` export.
  - `scenarios/shop.scenario.ts`, which exports `scenario`.
  - `scenarios/support/doubles/payments/register.ts` and `scenarios/support/doubles/payments/levers.ts`.
  - `scenarios/support/doubles/mail.ts`, a lone file with no folder.
- The `scenario registries` suite checks that:
  - Fixtures are collected by their `moduleFixture` export, and `api-keys` becomes the key `'api-keys': apiKeys`. Other files are ignored.
  - Files named `<name>.scenario.ts` are collected under their name into `scenarioFixtures`.
  - A `<name>.scenario.ts` file with no `scenario` export makes rendering reject, with the filename in the error.
  - Doubles folders with a `register` file feed `DOUBLES_REGISTRY` through `registerDouble`.
  - A folder exporting `registerDevelopmentDouble` appears only in `DEVELOPMENT_DOUBLES_REGISTRY`, not in the main doubles list.
  - Doubles folders with a `levers` file feed `LEVERS_REGISTRY` through `installLever`.
  - A doubles folder with only one of the two files appears only in the matching registry. Entries are sorted alphabetically (for example `billingDouble, paymentsDouble`).
  - `PERSONA_IDS_REGISTRY` collects `personaIds` exports. With none, it renders `modulePersonaIds = {  }`.
  - Deleting source files removes their entries from the output on the next render.
  - `staleScenarioRegistries` lists all six registries before a write. `writeScenarioRegistries` returns the same list. After that, both return `[]`.

## Relationships
Imports from `scripts/scaffold/scenario-registry.ts`: the registry path constants (`FIXTURE_REGISTRY`, `SCENARIO_REGISTRY`, `PERSONA_IDS_REGISTRY`, `DOUBLES_REGISTRY`, `DEVELOPMENT_DOUBLES_REGISTRY`, `LEVERS_REGISTRY`) and the functions `renderScenarioRegistries`, `staleScenarioRegistries` and `writeScenarioRegistries`. The tests pass the `identity` formatter as the third argument to each function.

## Notes
- Assertions are substring checks on generated text, so exact whitespace matters in places. One example is `{  }` for an empty object.
- The stale and write test expects the order fixture, scenario, persona IDs, doubles, development doubles, levers.
- It runs against a real temp directory (`os.tmpdir()`), not mocks, and removes it after each test.
