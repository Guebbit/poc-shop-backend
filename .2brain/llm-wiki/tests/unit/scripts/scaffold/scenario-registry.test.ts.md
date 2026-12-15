---
source: tests/unit/scripts/scaffold/scenario-registry.test.ts
generated_at: 2026-12-15T06:47:35.384967+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/scaffold/scenario-registry.test.ts

## Purpose
Jest unit tests for `scripts/scaffold/scenario-registry.ts`, the generator that builds registry files by scanning a `scenarios/` folder tree. The tests build a throwaway checkout in a temp directory, render the registries, and assert on the generated text. They check that entries come from the files on disk, with no hand-edited lists.

## Key elements
- `identity` — a pass-through formatter passed to the registry functions. The file's comment says Prettier can't load under Jest, so output is compared as generated.
- `root` / `write(relative, content?)` — the temp-directory root and a helper that writes a file there, creating parent folders.
- `rendered(file)` — calls `renderScenarioRegistries` and returns the content for one registry file, or `''` if it isn't found.
- `beforeEach` / `afterEach` — seed the temp root with:
  - fixture files `products.ts` and `api-keys.ts`, which export `moduleFixture`
  - `accounts.ts`, which exports no `moduleFixture`
  - `shop.scenario.ts`
  - a `payments` doubles folder with `register.ts` and `levers.ts`
  - `scenarios/support/doubles/mail.ts`, a file directly in the doubles folder rather than in a subfolder
  
  The root is removed after each test.
- Test cases, covering:
  - **Fixtures:** a file is collected by its `moduleFixture` export, and imports are aliased in camelCase (`api-keys` becomes `apiKeys`). Other files are ignored.
  - **Scenarios:** `<name>.scenario.ts` files are collected, and `scenarioFixtures` is built from them. A scenario file with no `scenario` export makes rendering reject with an error naming the file.
  - **Doubles:** `registerDouble` is collected from folders that have `register.ts`. A folder exporting `registerDevelopmentDouble` (from `development.ts`) goes only in the development list.
  - **Levers:** `installLever` is collected from folders that have `levers.ts`. A folder with only one of the two files appears only in the registry it has a file for. Lists are sorted by folder name.
  - **Persona ids:** `personaIds` exports from module files are spread into `modulePersonaIds`. The result is an empty object when there are none.
  - **Deletion:** deleting a source file or folder drops its entry on the next render.
  - **Write and stale:** `staleScenarioRegistries` lists all six registries before a write. `writeScenarioRegistries` returns the files it wrote. After that, both return `[]`, and the written fixture registry contains `products`.

## Relationships
Imports from `scripts/scaffold/scenario-registry.ts`: the registry path constants (`FIXTURE_REGISTRY`, `SCENARIO_REGISTRY`, `PERSONA_IDS_REGISTRY`, `DOUBLES_REGISTRY`, `DEVELOPMENT_DOUBLES_REGISTRY`, `LEVERS_REGISTRY`) and the functions `renderScenarioRegistries`, `staleScenarioRegistries` and `writeScenarioRegistries`. These are the only code under test.

## Notes
- Tests assert on substrings of the generated source, such as exact import lines and `= [paymentsDouble];`. They are sensitive to the generator's output formatting. An empty collection renders with two spaces, as in `{  }`.
- The registry functions take a formatter callback as their second argument, with the signature `(root, file, content) => Promise<string>`. The tests inject `identity` in its place.
- The stale and write order of the registries is asserted explicitly: fixture, scenario, persona ids, doubles, development doubles, levers.
