---
source: tests/unit/infrastructure/config/store.test.ts
source_sha256: 3e2635b1dbdc97662a7b839de55091c88024486cfb2880990923ea4c45f668d9
context_sha256: 2b4ef899e5d282f194775661bec528362e2b49675f86e3224d6a575284e15d0b
generated_at: 2026-12-19T12:44:49.244970+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/config/store.test.ts

## Purpose
Unit tests for `src/infrastructure/config/store.ts`, the environment store that reads `process.env` once and layers overrides on top. The tests pin down the contract that other slices rely on: a stable snapshot, overrides that win and can be undone exactly, and a version counter that changes only when a read could return something different.

## Key elements
- **`NAME`**: `NODE_STORE_TEST_VARIABLE`, a variable no real environment sets, so each case starts from "absent".
- **`dropSlot()`**: deletes the store's global slot (`Symbol.for('boilerplate-node-backend.config.store')`) on `globalThis`. It runs in both `beforeEach` and `afterEach`, so marks and state never carry between cases. It also drops the worker harness's mark.
- **Snapshot behavior**:
  - `process.env` is read once, so later writes are not seen.
  - Writes made before the first read are seen.
  - `refreshEnvironment()` re-takes the snapshot.
  - The same frozen object is returned until something changes.
- **Override behavior**:
  - Overrides win over the snapshot.
  - An `undefined` override hides the snapshot value, so the key is no longer `in` the environment.
  - Overrides never write to `process.env`.
- **Version**: `environmentVersion()` stays put on reads. It increases on an override and again on its restore.
- **Undo handle** (returned by `overrideEnvironment`):
  - It removes an override that was new.
  - It restores a previous override rather than the snapshot value.
  - It restores a previous "unset" override as unset.
- **Mark and reset**: `resetEnvironmentOverrides()` returns to the last `markEnvironmentOverrides()` state, not to empty.
- **`installEnvironment`**: lays overrides that last until the next reset removes them.
- **Registry reset**: after `jest.resetModules()`, a re-imported store still sees the same state.

## Relationships
- Imports `currentEnvironment`, `environmentVersion`, `installEnvironment`, `markEnvironmentOverrides`, `overrideEnvironment`, `refreshEnvironment` and `resetEnvironmentOverrides` from `@infrastructure/config/store` (`src/infrastructure/config/store.ts`), the file under test.
- Uses `setProcessEnvironment` from `@tests/environment` (`tests/support/environment.ts`) to write environment variables between reads.

## Notes
- The slot is dropped before the first case because the harness already took its snapshot at setup. Without the drop, a case that ran first would not see its own environment write.
- The store's state lives on `globalThis` under a `Symbol.for` key. This is why it survives `jest.resetModules()`, and why deleting that key is the only way to clear a mark.
