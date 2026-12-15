---
source: src/modules/users/tests/unit/actions.test.ts
source_sha256: a702f8af639cb5958b0fdfab182f65e7b172611b8cd229be98a84b631527160a
context_sha256: b615451e25e0157fd06124275208ef6a56704ccc44c281c1128f211ab72f2c4b
generated_at: 2026-12-14T14:47:36.888228+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/tests/unit/actions.test.ts

## Purpose
Unit tests for `userActionsFor`, treated as a pure table: caller role × account state → a set of action flags. The module comment says the same matrix over real routes is the users contract suite. Here each test names the permission key or account state that produces the result.

## Key elements
- `liveAccount`: a live, active `ActionsSubject` (`{ id: 'owner' }`) used as the common row.
- `callerOf(role, id = 'caller')`: helper that returns `callerContextAs(role, id).caller`, i.e. the `request.caller` for a staff role.
- `describe('userActionsFor — the keys')`: checks what each role's permissions allow.
  - A moderator gets `update`, `delete`, `hardDelete` and `deactivate`, but not `assignRole`, `revokeRole`, `restore` or `activate`.
  - `support` gets only `update`.
  - `admin` (holding `assign:Role`) gets `assignRole`, including on its own account.
  - `revokeRole` is offered only when the tenant-role flags are both `true`. It is `false` for a platform role (second flag `false`).
  - Neither role move is offered on a deleted account.
  - A caller without `assign:Role` gets neither role move, even on itself.
- `describe('userActionsFor — the protection of staff accounts')`:
  - When the staff-account flags are `true` and the caller cannot manage that account (a moderator), every flag is `false`.
  - The caller's own account is judged like any other.
- `describe('userActionsFor — the account's state')`:
  - `restore` is offered on an owner-scheduled deletion only while `now < purgeAt`. The optional fifth argument `now` is used to test this.
  - A deleted account gets `delete: false`, `restore: true` and `hardDelete: true`.
  - `activate` and `deactivate` follow `active`, and a missing `active` is read as active.

## Relationships
- `src/modules/users/services/actions.ts`: provides `userActionsFor` and the `ActionsSubject` type, which are the code under test. The calls are `userActionsFor(subject, bool, bool, caller, now?)`.
- `tests/support/callers.ts`: imported through the `@tests/callers` alias for `callerContextAs`, which builds the caller contexts for each role.

## Notes
- The two boolean arguments are passed positionally. In the tests they appear as `(false, false)` for an ordinary account and `(true, true)` for a staff account or tenant role. The test names suggest they mean "staff account" and "tenant role", but the file does not name them.
- The `revokeRole` test shows `(true, false)` as a platform role, so the second flag appears to be the tenant-role one.
- Test data uses fixed dates for `deletedAt`, `purgeAt` and `now`, so the `purgeAt` boundary test is deterministic. Other deleted-account tests use `new Date()`.
