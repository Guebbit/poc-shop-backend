---
source: tests/unit/infrastructure/config/store.test.ts
source_sha256: 051871bf863bee5e7ea220d2298118c0db598b1fe44e744677bf66247123208b
context_sha256: 2b4ef899e5d282f194775661bec528362e2b49675f86e3224d6a575284e15d0b
generated_at: 2026-12-15T06:43:25.723245+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/config/store.test.ts

## Purpose
Unit tests for `src/infrastructure/config/store.ts`, the environment store that reads `process.env` once and layers overrides on top. The suite pins the contract other slices rely on: a stable snapshot, overrides that win and can be undone exactly, and a version counter that changes only when a read could return something different.

## Key elements
- `NAME` (`NODE_STORE_TEST_VARIABLE`): a variable no real environment sets, so each case starts with it absent.
- `afterEach` hook: deletes the store's global slot (`Symbol.for('boilerplate-node-backend.config.store')`) from `globalThis`, so state, including a mark, doesn't carry into the next case.
- Snapshot cases:
  - `process.env` is read once, so a later write isn't seen.
  - A write made before the first read is seen.
  - `refreshEnvironment` retakes the snapshot, and only that call does.
  - `currentEnvironment()` returns the same object until something changes.
  - The returned object is frozen.
- Override cases:
  - `overrideEnvironment` wins over the snapshot.
  - An `undefined` value means "unset", which hides the snapshot value (`'NODE_ENV' in env` is false).
  - Overrides never write to `process.env`.
- Version case: `environmentVersion()` doesn't move on a plain read. It increases on an override and again on the restore.
- Undo cases (the function `overrideEnvironment` returns):
  - It removes an override that wasn't there before.
  - It restores the previous override, not the snapshot value.
  - It restores an "unset" override as unset.
- Mark and reset cases:
  - `resetEnvironmentOverrides` returns to the last `markEnvironmentOverrides` state, not to empty.
  - `installEnvironment` lays overrides that last until a reset removes them.
- Registry reset case: after `jest.resetModules()`, a re-imported store still sees the earlier override.

## Relationships
- Imports `currentEnvironment`, `environmentVersion`, `installEnvironment`, `markEnvironmentOverrides`, `overrideEnvironment`, `refreshEnvironment` and `resetEnvironmentOverrides` from `@infrastructure/config/store` (`src/infrastructure/config/store.ts`), the module under test.
- Uses `setProcessEnvironment` from `@tests/environment` (`tests/support/environment.ts`) to change the process environment between reads.

## Notes
- The `afterEach` also removes the worker's harness mark along with the store's slot. The file's comment says this is harmless because nothing here depends on that mark.
- The registry-reset test works because store state sits on a `globalThis` symbol slot, not in module-local state. That is also why the `afterEach` has to clear the slot by hand.
