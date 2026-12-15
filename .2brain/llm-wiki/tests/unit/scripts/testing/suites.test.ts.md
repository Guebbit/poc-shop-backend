---
source: tests/unit/scripts/testing/suites.test.ts
generated_at: 2026-12-14T16:51:52.542767+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/testing/suites.test.ts

## Purpose
Unit tests for `isOutsideLightGate`, which decides which staged files the pre-commit hook runs in addition to `complete:light:gates`. The tests assert both failure directions: a false negative would let a new integration test skip the commit gate, and a false positive would rerun a file that light already ran.

## Key elements
- `describe('isOutsideLightGate')` has three `it.each` tables:
  - **Picked (returns `true`)**: test files in layers light leaves out. These are `tests/integration/...`, `tests/contract/...`, `tests/fuzz/...`, and the module-local `src/modules/<module>/tests/integration/...` and `src/modules/<module>/tests/contract/...`.
  - **Skipped, light already runs them (returns `false`)**: `tests/unit/...`, `tests/cross-cutting/...`, and `src/modules/<module>/tests/unit/...`.
  - **Skipped, not a jest test file (returns `false`)**: a plain source file under `src/modules/`, a support file under `tests/support/`, and a `.test.ts` file placed directly in a module directory rather than inside a `tests/` layer directory.

## Relationships
- Imports `isOutsideLightGate` from `scripts/testing/suites.ts`, the only module under test. The test only exercises its path-in, boolean-out behavior.

## Notes
- Tests are pure path-string checks. Nothing is run or touched on disk.
- Both top-level and per-module `tests/` layouts are covered, so a change to the layer rules needs matching cases in both.
