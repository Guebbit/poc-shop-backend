---
source: tests/unit/scripts/testing/suites.test.ts
source_sha256: 8dbd6a43316846296504f728f5346eebcc26b5db5a9cf9eceb04a06a7c84e528
context_sha256: 840faeeaf4360bf95d56c7fee1cb30c7cb51acf2c7ea0a9680673e44d68a5620
generated_at: 2026-12-19T12:51:19.295310+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scripts/testing/suites.test.ts

## Purpose
Unit tests for `isOutsideLightGate`, which decides which staged files the pre-commit hook must run in addition to `complete:light:gates`. The tests guard both failure modes. A false "false" would let a new integration test skip the commit gate. A false "true" would rerun a file that the light gate already ran.

## Key elements
- `describe('isOutsideLightGate')`: the only suite. It is built from three `it.each` tables.
- **Returns `true`** (layers light leaves out):
  - `tests/integration/**`
  - `tests/contract/**`
  - `tests/fuzz/**`
  - module-local `src/modules/<module>/tests/integration/**`
  - module-local `src/modules/<module>/tests/contract/**`
- **Returns `false`** (light already runs these):
  - `tests/unit/**`
  - `tests/cross-cutting/**`
  - module-local `src/modules/<module>/tests/unit/**`
- **Returns `false`** (not a jest test file):
  - plain source files under `src/modules/<module>/` (for example a `service.ts`)
  - support files under `tests/support/`
  - a `*.test.ts` file that sits directly in a module directory rather than under a `tests/` directory

## Relationships
- Imports `isOutsideLightGate` from `scripts/testing/suites.ts`, the only module under test.

## Notes
- All cases use path strings only, with no filesystem access or mocking.
- Test names include the path, so a failure shows which classification broke.
- Module-local test directories are covered at both the root `tests/` level and under `src/modules/*/tests/`.
- The header comment links to `docs/reference/package-scripts.md#test-scripts` for background on the test scripts.
