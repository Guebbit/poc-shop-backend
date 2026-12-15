---
source: tests/integration/persistence/revision.test.ts
source_sha256: 2c486183dbf2e6ab3a7073054bbd795afc7a6276109cf81c763241c5b2cac897
context_sha256: 9b85591d474eeceb627246ba9cba0535a68c61f33390f409d3f94141ac6c3126
generated_at: 2026-12-14T15:46:40.626014+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/persistence/revision.test.ts

## Purpose

Integration tests that run the edit-counter plugin (`revisionPlugin`) against a real test database. They check what a mock can't: that the counter advances through a server-side `$inc` (so concurrent writers can't both write N+1), that it moves exactly when `updatedAt` moves and not otherwise, and that it works through every write form the repositories use. A throwaway scratch model carries the plugin, so the behavior under test belongs to the plugin and not to any one module.

## Key elements

- `setupTestDb()`: called at module level to provide the real database for the suite.
- `Probe` / `probeSchema` / `probeModel`: a scratch model (`RevisionProbe`) with a required `name` string and a `tags` string array. It has `timestamps: true` and `revisionPlugin` applied.
- `transform`: the result of `applySerialization(probeSchema)`. It is used to serialize lean rows the way `toJSON` does for hydrated documents.
- `storedRevision(id)`: reads the raw stored `EDIT_REVISION` value off the collection with `.lean()`.
- `describe('editRevision')` cases:
  - A new row starts at 0 and has no `__v`.
  - `save()` with an edit moves the counter by 1, both in the database and in memory (`versionOf(row)`).
  - Two writers holding the same copy both land, and the counter ends at 2.
  - The counter does not move for a `save()` with nothing to write.
  - The counter does not move for `save({ timestamps: false })`.
  - The counter moves for a `save()` whose only change is `markModified('updatedAt')`. The test uses `freezeDate` and `advanceDate(10)` so that `updatedAt` really changes.
  - An `it.each` over `updateOne`, `updateMany` (with `$push`), `findOneAndUpdate` and an update pipeline (`updatePipeline: true`) checks that each moves the counter to 1.
  - A query update with `timestamps: false` does not move the counter.
  - An update that sets `updatedAt` by hand with `timestamps: false` does move it (the `markEdited` pattern).
  - `EDIT_REVISION` is absent from both `toJSON()` output and the transformed lean output. `versionOf(...)` still returns 1 for each.

## Relationships

- `src/infrastructure/persistence/revision-plugin.ts`: the code under test. It supplies `revisionPlugin` and the `EDIT_REVISION` field name.
- `src/infrastructure/persistence/serialize.ts`: `applySerialization` builds the wire-shape transform. The final test uses it to check that the counter is hidden.
- `src/infrastructure/persistence/versioning.ts`: `versionOf` reads the counter back from a document or a serialized object.
- `tests/support/setup-test-db.ts`: `setupTestDb` provides the database lifecycle for the tests.
- `tests/support/clock.ts`: `freezeDate` and `advanceDate` control time in the `markModified('updatedAt')` test.

## Notes

- The tests import helpers through the `@tests/...` and `@infrastructure/...` path aliases.
- The clock-controlled test restores real timers in a `finally` block with `jest.useRealTimers()`. This is needed because within one millisecond the `updatedAt` stamp, and so the counter, would not change.
- The concurrency test's inline comment mentions tags, but the test itself only changes `name`.
- The test's `If-Match` remark implies the counter makes optimistic-concurrency headers unnecessary for avoiding lost increments. The test does not exercise any HTTP layer.
