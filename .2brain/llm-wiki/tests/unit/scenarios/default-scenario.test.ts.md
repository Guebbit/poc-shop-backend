---
source: tests/unit/scenarios/default-scenario.test.ts
source_sha256: 4033f0394d147d96229f62ea244d8c1f1372472ad793ac190094f669eaaa084f
context_sha256: 6afe633084b8e856a94b5f8eec96d089dd340e23121403693e918097fff7be4a
generated_at: 2026-12-14T16:34:33.673287+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/default-scenario.test.ts

## Purpose
Unit tests for `DEFAULT_SCENARIO`, the scenario name used when a caller doesn't name one. The expected order is `shop`, then `furnished`, then `blank`. The tests replace the generated scenario registry for each case. The real registry depends on whichever tree the suite runs in, and core has no `shop`. The answer is read through the public `DEFAULT_SCENARIO` constant, so the tests check the order as callers see it.

## Key elements
- `stub` — a minimal scenario stand-in (`seed` resolving to `[]`, empty `subjects`). The registry only needs to carry the name.
- `defaultOver(names)` — a helper that:
  - runs inside `jest.isolateModulesAsync`, so the import gets its own module registry and the real one is left alone;
  - mocks `@scenarios/scenarios.generated` with `jest.doMock`, so `scenarioFixtures` maps each given name to `stub`;
  - dynamically imports `@scenarios/index` and returns its `DEFAULT_SCENARIO`;
  - calls `jest.dontMock` on the generated module afterwards.
- `describe('DEFAULT_SCENARIO')` cases:
  - `['furnished', 'shop']` gives `shop`, so `shop` wins even beside `furnished`.
  - `['furnished']` gives `furnished`.
  - `[]` gives `blank`.

## Relationships
- Imports `DEFAULT_SCENARIO` from `scenarios/index.ts` (via the `@scenarios/index` alias), which computes it from the scenario registry. This is the only module the file imports directly. The tests assert the `shop` / `furnished` / `blank` order it produces.

## Notes
- The dynamic import inside `isolateModulesAsync` is needed so that `DEFAULT_SCENARIO` is re-evaluated against each mocked registry. A static import would be evaluated once against the real one.
- `jest.dontMock` runs after the isolated block, so the mock does not carry over to other cases or files.
