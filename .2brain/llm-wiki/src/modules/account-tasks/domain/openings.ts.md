---
source: src/modules/account-tasks/domain/openings.ts
source_sha256: 27012514110f3e443353912db1d10a46a7790635d3fbabe6e643f6f7cdf68b5c
context_sha256: fcc0a422091e57f00ca6a44117bfa08aca00bc4a9df5911fb554a21d57e805a3
generated_at: 2026-12-19T11:11:14.282104+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account-tasks/domain/openings.ts

## Purpose
Defines, as pure data, what a failed data export opens as an account to-do. The text carries only the account id (no name or address), because it lands in the inbox of every staff member who holds the routed permission set.

## Key elements
- `AccountOpening` (interface): the first facts of an account to-do, namely `kind`, `routeSet` (the permission set that works it and whose holders are notified), `link` (`{ type, id }` of the record it concerns), `subjectId` (the account the export and erasure follow), `subject` (inbox line), `message` (task body) and `dueAt`. It is the structural equivalent of `tasks`' `SystemOpening` without `work`.
- `exportFailedOpening(failure, now)`: builds an `AccountOpening` for a data export that could not be built.
  - It uses `TaskKind.export_failed`, routes to the `'UserErasure'` permission set, and links to the user (`TaskLinkType.user`) with `failure.userId` as both link id and `subjectId`.
  - The subject is "Data export failed". The message names the account id and tells staff to ask the person to request the export again or to find out why it failed.
  - `dueAt` is `now` plus 72 hours.
- `REVIEW_WINDOW_MS` (private): 72 × `HOUR_MS`, the time allowed to look at a failed export.

## Relationships
- `@domain-primitives/time` (`src/domain-primitives/time.ts`): supplies `HOUR_MS` for the review window.
- `@types` (`src/types/index.ts`): supplies `TaskKind` and `TaskLinkType`.
- `@api/permission-vocabulary`: supplies the `PermissionSetName` type for `routeSet`.
- `src/modules/account-tasks/services/tasks.ts`: per the file's comments, the service adds the staff screen to the opening and hands it to `tasks`, where the compiler checks it against `SystemOpening`.
- `src/modules/account-tasks/domain/index.ts`: a sibling in the domain folder. This file does not state how the index uses it.
- `src/modules/account-tasks/tests/unit/openings.test.ts`: the unit test for this file.

## Notes
- `AccountOpening` is declared structurally here because a domain file may not import a sibling module. Compatibility with `SystemOpening` is enforced where the service passes the value to `tasks`, not in this file.
- The to-do links to the person, not to the export. This keeps one to-do open per person, and a later ready export closes it.
- `now` is a parameter, so the function is deterministic and has no side effects.
- The message says the person is owed their file "within a month", while `dueAt` is only 72 hours out. These are two different deadlines.
