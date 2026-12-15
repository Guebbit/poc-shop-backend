---
source: tests/unit/infrastructure/config/store.test.ts
generated_at: 2026-12-14T16:19:42.127269+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/config/store.test.ts

## Purpose
Unit tests for `src/infrastructure/config/store.ts`, the environment store that reads `process.env` once and layers overrides on top. The tests pin the contract that slices depend on: a stable snapshot, overrides that win and can be undone exactly, and a version counter that changes only when a read could return something different.

## Key elements
- `NAME` (`NODE_STORE_TEST_VARIABLE`): a variable assumed absent from any real environment, so each case starts from "unset".
- `afterEach`: deletes the store's global slot (`Symbol.for('boilerplate-node-backend.config.store')`) via `Reflect.deleteProperty`, so one case's marks and state don't leak into the next. It also drops the worker harness mark, which the file says nothing here depends on.
- Snapshot tests:
  - `process.env` is read once, so a later write is not seen.
  - A write made before the first read is seen.
  - `refreshEnvironment()` retakes the snapshot.
  - `currentEnvironment()` returns the same object until something changes.
  - The snapshot is frozen.
- Override tests:
  - An override beats the snapshot value.
  - An `undefined` override means "unset" and hides the snapshot value.
  - Overrides never write to `process.env`.
- Version test: `environmentVersion()` is unchanged by reads, and increases on both an override and its restore.
- `the undo an override hands back` (nested describe): the function returned by `overrideEnvironment` removes a new override, restores a previous override (not the snapshot value), and restores an "unset" override as unset.
- Mark/reset tests: `resetEnvironmentOverrides()` returns to the last `markEnvironmentOverrides()` state, not to empty. `installEnvironment()` lays overrides that last until a reset removes them.
- Registry test: after `jest.resetModules()`, a re-imported store still sees the same overrides.

## Relationships
- Imports and exercises `currentEnvironment`, `environmentVersion`, `installEnvironment`, `markEnvironmentOverrides`, `overrideEnvironment`, `refreshEnvironment` and `resetEnvironmentOverrides` from `@infrastructure/config/store` (`src/infrastructure/config/store.ts`).
- Uses `setProcessEnvironment` from `@tests/environment` to mutate `process.env` for the snapshot cases. The graph lists this helper as `tests/support/environment.ts`.

## Notes
- The state-surviving-reset test depends on the store keeping its state in a `Symbol.for` global slot, not in module scope. That is why `afterEach` clears that slot.
- Tests assume `NODE_ENV` is set in `process.env`. The reset test compares against `process.env.NODE_ENV` after clearing an `undefined` override.
