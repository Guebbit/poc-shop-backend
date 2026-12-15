---
source: tests/unit/infrastructure/persistence/changes.test.ts
source_sha256: 386025b6459ad9e81ca655484260c4243c95bdfde3328a004239af46748b73bd
context_sha256: 8112a616f98be0871686d9846c5e49813740f7da8da2a7695d788e6834b8312f
generated_at: 2026-12-14T16:28:21.112685+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/persistence/changes.test.ts

## Purpose
Unit tests for the two helpers in `@infrastructure/persistence/changes`: `clearedOrValue` and `setAndUnset`. The file's header comment describes `clearedOrValue` as the one fact every module's `update()` depends on to turn a change-set's `null` into `$unset` on save.

## Key elements
- **`describe('clearedOrValue')`**
  - Checks that `null` becomes `undefined`.
  - Checks that other values pass through unchanged, using `'x'`, `0` and `false`.
- **`describe('setAndUnset')`**
  - Checks that a defined value goes under `$set` and an `undefined` one under `$unset` as `{ key: 1 }`, e.g. `{ status: 'paid', note: undefined }`.
  - Checks that falsy values (`0`, `false`, `''`, `null`) stay on the `$set` side, because only `undefined` clears.
  - Checks that an empty half is omitted from the result. `{ a: undefined }` gives only `$unset`, and `{}` gives `{}`. The test names this as something Mongo would refuse.

## Relationships
- Imports `clearedOrValue` and `setAndUnset` from `src/infrastructure/persistence/changes.ts`, the only module under test.

## Notes
- The two functions work as a pair. `clearedOrValue` maps `null` to `undefined`, and `setAndUnset` treats `undefined` as the signal to unset. In `setAndUnset` itself, `null` is kept as a value under `$set`.
- The tests assert exact output shapes with `toEqual`, so adding extra keys such as empty `$set` or `$unset` objects would fail them.
