---
source: tests/unit/scripts/testing/suites.test.ts
generated_at: 2026-12-15T06:47:44.289628+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/testing/suites.test.ts

## Purpose
Unit tests for `isOutsideLightGate`, which decides which staged files the pre-commit hook must run in addition to `complete:light:gates`. The tests assert both failure directions. A wrong `false` would let a new integration test skip the commit gate. A wrong `true` would rerun a file the light gate already ran.

## Key elements
- `describe('isOutsideLightGate')` holds three table-driven `it.each` groups, each taking a path string:
  - **Returns `true`** (layers light leaves out):
    - `tests/integration/...`
    - `tests/contract/...`
    - `tests/fuzz/...`
    - module-level `src/modules/<name>/tests/integration/...`
    - module-level `src/modules/<name>/tests/contract/...`
  - **Returns `false`** (layers light already runs):
    - `tests/unit/...`
    - `tests/cross-cutting/...`
    - module-level `src/modules/<name>/tests/unit/...`
  - **Returns `false`** (not a jest test file):
    - a plain source file under a module (`service.ts`)
    - a support file, `tests/support/stub.ts`
    - a `.test.ts` file placed directly in a module folder, outside a test layer directory

## Relationships
- Imports `isOutsideLightGate` from `scripts/testing/suites.ts`, the only unit under test.

## Notes
- The cases cover both root-level `tests/<layer>/` and per-module `src/modules/*/tests/<layer>/` locations.
- Matching depends on both the layer directory and being a test file. `tests/support/stub.ts` and the module-level `.test.ts` file outside a layer directory each fail one of those conditions and are expected to return `false`.
