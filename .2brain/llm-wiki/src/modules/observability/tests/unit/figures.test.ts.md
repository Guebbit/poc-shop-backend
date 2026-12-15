---
source: src/modules/observability/tests/unit/figures.test.ts
source_sha256: d6319423df7f5d3a624adab856b62daa28aed2bb37a4fe7367b0aa1ec853701b
context_sha256: 1e6e981538dc4e205c23776b0efcf88dcf42e09c2050dd638a2e0cf893dc178b
generated_at: 2026-12-14T13:15:55.521918+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/observability/tests/unit/figures.test.ts

## Purpose
Unit tests for `readFigures`, the function that gathers the totals other modules contribute to the observability overview. The tests cover four cases: no figures registered, a figure that resolves to zero, a figure that rejects, and a figure that throws synchronously. The module doc says the actual keys and numbers belong to the contributing modules and are tested there.

## Key elements
- `jest.mock('@infrastructure/adapters/logger', ...)`: replaces `logger` with `info`, `warn` and `error` mocks.
- `beforeEach` calls `jest.clearAllMocks()`. `afterEach` calls `setFigures({})` so no registrations carry over between tests.
- Test "answers nothing, not an empty list...": with nothing registered, `readFigures()` resolves to no value (asserted with `toBeUndefined`), not an empty list.
- Test "answers a zero as a value, in registration order": figures `a.none` (resolves 0) and `b.some` (resolves 7) give `[{ key: 'a.none', value: 0 }, { key: 'b.some', value: 7 }]`. A zero is kept as a real value.
- Test "answers a rejected or throwing figure without a value...":
  - A rejecting figure and a synchronously throwing figure each give `{ key }` with no `value` property at all. The test asserts `not.toHaveProperty('value')`, so absent is distinct from zero.
  - A later healthy figure (`c.fine`, value 3) is still read.
  - The mocked logger's `error` is called twice, with objects containing `figure: 'a.rejects'` (plus an `Error` under `error`) and `figure: 'b.throws'`.

## Relationships
- `src/modules/observability/services/figures.ts`: the module under test. The file imports `readFigures` and `setFigures` from it. `setFigures` registers the figure providers (a map of key to function returning a promise) and resets them between tests.
- `src/infrastructure/adapters/logger.ts`: mocked, not run. The tests use the mocked `logger` to check that failures are logged with the figure key and error.

## Notes
- Result order follows the order of the keys passed to `setFigures`.
- A failing figure never fails the whole read. It is reported as a key without a value and logged.
