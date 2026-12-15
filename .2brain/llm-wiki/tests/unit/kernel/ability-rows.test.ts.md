---
source: tests/unit/kernel/ability-rows.test.ts
source_sha256: e774788e4b89475d83d5cd2398b05cbcd8d8b801849edc8a816b8cb0e957c64a
context_sha256: 4aa31c631a9ca664ef1faf7ab8204d8beedd0e76df80f20764151176161aa39d
generated_at: 2026-12-14T16:31:51.930901+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/kernel/ability-rows.test.ts

## Purpose
Unit tests for two helpers exported from `@kernel/ability`: `permitsOnRows`, which answers "may this caller update or delete this particular row?", and `holdsSet`, which tells whether a caller holds a named set of rules. The tests pin down that per-row answers come from the same ability (the `authorization.yaml` conditions such as `userId: $caller.id`) that the query filter is compiled from. The file is tagged `// requires-module: notes`.

## Key elements
- `rowOf(userId)`: local helper that builds a note-like row `{ userId, status: 'draft' }`.
- `describe('permitsOnRows')`: `permitsOnRows(caller, 'Note', actions)` returns a function that maps a row to `{ action: boolean }`. Cases covered:
  - An `editor` may update and delete rows they own, but not another author's.
  - An `admin` may act on anyone's row.
  - A `customer` with no rule for `Note` gets `false` for every action.
  - A row carrying a different `tenantId` does not change the result. The caller's own tenant is used.
- `describe('holdsSet')`: `holdsSet(caller, setName)` returns a boolean. Cases covered:
  - It is `false` for an undeclared set (`NoSuchSet`), even for an admin.
  - It is `true` for an unrestricted admin on `NoteManagement`.
  - It requires every rule in the set. A `moderator` holds `NoteDisplay` but not `NoteManagement`.
  - It is `false` for a `customer` holding none of the set.

## Relationships
- `src/kernel/ability.ts`: the module under test, imported via the `@kernel/ability` alias. It provides `permitsOnRows` and `holdsSet`.
- `tests/support/callers.ts`: supplies `callerAs(role, id)`, which builds the caller objects used in every test.

## Notes
- The tests rely on the role and rule configuration of the `notes` module (`editor`, `admin`, `moderator`, `customer`; sets `NoteDisplay` and `NoteManagement`). The inline comment says `NoteDisplay` is `display:Note` and `NoteManagement` adds `admin:Note`.
- The `tenantId` test checks only the `update` action.
