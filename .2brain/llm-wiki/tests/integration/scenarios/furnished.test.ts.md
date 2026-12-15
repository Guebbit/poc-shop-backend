---
source: tests/integration/scenarios/furnished.test.ts
source_sha256: d5ced6860ae9ee7586883b70f3cca20c50480bf5b6b1c29063270c40a0d6a03f
context_sha256: e09512117e8d453372ce9759b504b0863fa556c051c63d81f80e1dc17aa48b7f
generated_at: 2026-12-14T15:48:36.303403+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/scenarios/furnished.test.ts

## Purpose
Integration test for the `furnished` scenario, which is a seed-only scenario. It is the fallback default on a tree with no `shop`, so what it writes is what a core demo opens on, here the `note` module's rows. The test builds the scenario without an Express app, which shows that the scenario drives no history.

## Key elements
- `// requires-module: notes` header: marks the test as depending on the `notes` module.
- `setupTestDb()`: called at module level to prepare the test database.
- `describe('the `furnished` scenario')` with a single test:
  - Calls `buildScenario('furnished')`.
  - Asserts that `noteModel.distinct('title')` contains `'Welcome to the notes module'`.
  - Asserts that the returned subjects equal `{}`, so the scenario pins no subject.

## Relationships
- `scenarios/index.ts`: supplies `buildScenario` (imported as `@scenarios/index`), which runs the `furnished` scenario.
- `src/modules/notes/model.ts`: supplies `noteModel` (imported as `@modules/notes/model`), which is queried to check the seeded rows.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb` (imported as `@tests/setup-test-db`), which sets up the database the scenario seeds into.

## Notes
- No Express app is created. That is the point of the test, because it shows the scenario is seed-only.
- An empty subjects object (`{}`) is the expected result.
