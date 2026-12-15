---
source: tests/unit/scripts/scaffold/scenario-registry.test.ts
generated_at: 2026-12-14T16:50:34.717423+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/scaffold/scenario-registry.test.ts

## Purpose
Jest unit tests for the scenario registry generator in `scripts/scaffold/scenario-registry.ts`. The generator scans a `scenarios/` folder and produces registry source files. The tests check which files each registry collects, what the generated text contains, and how the write and stale-check flow behaves. Every test builds a throwaway checkout in a temp directory.

## Key elements
- `identity`: a stand-in formatter that returns content unchanged. The file's comment says Prettier cannot load under Jest, so registries are compared as generated.
- `write(relative, content)`: creates a file, and its folders, under the temp `root`.
- `rendered(file)`: calls `renderScenarioRegistries` and returns the content of one generated registry, or `''` if it is missing.
- `beforeEach` / `afterEach`: create a temp root seeded with fixtures and then delete it. The seed files, all under the temp root's `scenarios/` folder, are:
  - `products.ts` and `api-keys.ts`, which export `moduleFixture`
  - `accounts.ts`, which does not
  - `shop.scenario.ts`
  - `support/doubles/payments/{register,levers}.ts`
  - `support/doubles/mail.ts`, a plain file directly in the doubles folder (not inside a per-double subfolder)
- The test cases cover these behaviours:
  - **Fixtures:** a file is collected only if it exports `moduleFixture`. Names are camel-cased for imports, as in `api-keys` → `apiKeys`.
  - **Scenarios:** `<name>.scenario.ts` files are collected under their name. A scenario file with no `scenario` export makes rendering reject, naming the file in the error.
  - **Doubles:** each doubles folder with a `register.ts` contributes its `registerDouble`. A folder that exports `registerDevelopmentDouble` goes only in the development list.
  - **Levers:** each folder with a `levers.ts` contributes its `installLever`.
  - **Partial folders:** a folder with only one of its two files appears only in the registry it has a file for. Entries are ordered, for example `[billingDouble, paymentsDouble]`.
  - **Persona ids:** module files that declare `personaIds` are spread into `modulePersonaIds`. With none declared, the result is an empty object.
  - **Deleted files:** removing a source file removes its entry on the next render.
  - **Write and stale check:** the flow runs in order, as described below.

## Relationships
Everything under test comes from `scripts/scaffold/scenario-registry.ts`:
- Registry path constants: `FIXTURE_REGISTRY`, `SCENARIO_REGISTRY`, `PERSONA_IDS_REGISTRY`, `DOUBLES_REGISTRY`, `DEVELOPMENT_DOUBLES_REGISTRY`, `LEVERS_REGISTRY`.
- Functions: `renderScenarioRegistries`, `staleScenarioRegistries`, `writeScenarioRegistries`.

Each function takes `(root, formatter)`, and the tests pass `identity` as the formatter.

## Notes
- In the write and stale test, a fresh root reports all six registries stale. `writeScenarioRegistries` returns the six paths it wrote. After that, `staleScenarioRegistries` and a second `writeScenarioRegistries` both return `[]`, so writing is idempotent.
- The expected strings include exact spacing, such as the empty-object output `{  }`. These assertions are sensitive to generator formatting.
- Registries are derived entirely from the filesystem, so removing a file is enough to drop its entry and nothing needs hand-editing.
