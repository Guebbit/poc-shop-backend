---
source: src/modules/tasks/tests/unit/routing.test.ts
source_sha256: 79938659aadbba4f6585e43597543fef1ad5677775b5358d4f53f0d45d94462d
context_sha256: 34c0d5c707ca4b86df4b9a407135cc7ada604633d9e91db638f1552c8cde3d5a
generated_at: 2026-12-14T14:31:32.390359+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/unit/routing.test.ts

## Purpose
Unit tests for task routing and jurisdiction. They check that contact messages and system tasks are routed to real permission sets, that an administrator holds every set a task can be routed to, and that a caller sees a task only if they hold its route set (visitor tasks are the exception).

## Key elements
- `NOW`: fixed date (`2030-05-01T10:00:00Z`) passed to `exportFailedOpening` so the test is deterministic.
- `describe('routing')`:
  - Asserts `CONTACT_ROUTE_SET` is `'TaskDisplay'`.
  - For a failed-export opening (`exportFailedOpening(...).routeSet`) and for `CONTACT_ROUTE_SET`, asserts the route set's name appears in `PERMISSION_SETS`.
  - For the same two route sets, asserts every rule of the set is in `permissionsOfRole('admin')`. This is the "no special case" admin check.
- `describe('the jurisdiction of a system task')`, using a `review` task with `source: TaskSource.system` and `routeSet: 'UserErasure'`:
  - A `moderator` holds `UserErasure` (via `heldRouteSets`) and `inJurisdiction` returns true.
  - A `support` caller gets false.
  - An `admin` gets true.
  - A visitor-source task (`TaskSource.visitor`, `routeSet: 'TaskDisplay'`) is visible to `support`.

## Relationships
- `src/modules/tasks/access.ts`: provides `heldRouteSets` and `inJurisdiction`, the functions under test.
- `src/modules/tasks/domain/index.ts`: provides `CONTACT_ROUTE_SET` and `exportFailedOpening`.
- `src/modules/tasks/domain/system.ts`: not imported directly. It is presumably where the system-task openings behind `exportFailedOpening` are defined.
- `src/kernel/permissions.ts`: provides `PERMISSION_SETS` and `permissionsOfRole`, used to check that route sets are declared and that admin holds their rules.
- `src/types/index.ts`: provides the `TaskSource` enum (`system`, `visitor`).
- `tests/support/callers.ts`: provides `callerAs(role)`, which builds test callers for `moderator`, `support` and `admin`.

## Notes
- The admin tests derive their expectation from `PERMISSION_SETS` and `permissionsOfRole('admin')`, not from a hard-coded list. A new route set that admin lacks, or one missing from `PERMISSION_SETS`, makes them fail.
- If a route set name is not found in `PERMISSION_SETS`, `set?.rules.every(...)` evaluates to `undefined` and the admin test fails.
- The `review` task fixture is a plain object with only `source` and `routeSet`.
