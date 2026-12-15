---
source: tests/unit/scenarios/seed.test.ts
source_sha256: bdb9bbee975f06707a8ae04518266fc9e63982dfaba0b8033c786aec7235e835
context_sha256: e71e352338ccb37bafdaacb8ce4642d0b841f4bc774f7d863e954b5db142f2cd
generated_at: 2026-12-14T16:36:24.440926+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/seed.test.ts

## Purpose
Unit tests for `insertIfAbsent` from `@scenarios/seed`, the insert-if-absent policy used by scenario module seeders. The file exists to exercise both outcomes directly with mocked repositories. The `skipped` branch is what makes `scenario:apply` idempotent on every container boot, and no other unit covered it (the db suites always seed into a dropped database).

## Key elements
- `FIXTURE`: a one-row fixture, `{ _id: ObjectId('65de646a44f861fd83c13f13'), name: 'row' }`, with a fixed id.
- Test "creates when no document carries the pinned id": `findById` resolves `null`. It expects `insertIfAbsent` to resolve `'created'` and `create` to be called with `FIXTURE`.
- Test "skips when the id already exists": `findById` resolves the fixture. It expects `'skipped'` and that `create` is never called, so a second boot is a no-op rather than a rewrite.

## Relationships
- Imports `insertIfAbsent` from `scenarios/seed.ts` (via the `@scenarios/seed` alias) and tests it as the only subject.
- Calls it with a minimal in-test repository object exposing `findById` and `create`. No database is involved.

## Notes
- The header comment says the skip arm was invisible to coverage once the persistence directory dropped out of the threshold globs. These tests keep that branch covered.
- The return values `'created'` and `'skipped'` are the contract being asserted.
