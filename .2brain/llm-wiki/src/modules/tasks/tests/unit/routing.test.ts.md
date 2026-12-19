---
source: src/modules/tasks/tests/unit/routing.test.ts
source_sha256: a7024054f415a2379563410607548bd66fdafd9aa2e765c6f3bd09fdbd2e2fe0
context_sha256: 2c1e03c4b6c850d1f397a8835a826c1131f03c6536fde776c4b9563532401baf
generated_at: 2026-12-19T12:16:32.923249+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/unit/routing.test.ts

## Purpose
Unit tests for task routing and jurisdiction. They check that contact messages route to the permission set that reads them, that system tasks are visible only to callers who hold the task's route set, and that an administrator is never locked out of a routed task.

## Key elements
- **`describe('routing')`**
  - Asserts `CONTACT_ROUTE_SET` is `'TaskDisplay'`.
  - Asserts that name appears among the `PERMISSION_SETS` names.
  - Asserts every rule of that set is held by the `admin` role, using `permissionsOfRole('admin')`. This shows admin gets it with no special case.
- **`describe('the jurisdiction of a system task')`**
  - Uses a fixture `review = { source: TaskSource.system, routeSet: 'UserErasure' }`.
  - `heldRouteSets(callerAs('moderator'))` contains `'UserErasure'`. `inJurisdiction` is true for a moderator and false for `support`.
  - `inJurisdiction` is true for `admin`.
  - A `TaskSource.visitor` task (routeSet `'TaskDisplay'`) is in jurisdiction for a `support` caller.

## Relationships
- `src/kernel/permissions.ts`: provides `PERMISSION_SETS` and `permissionsOfRole`, used to validate the contact route set and admin's coverage of it.
- `src/modules/tasks/access.ts`: provides `heldRouteSets` and `inJurisdiction`, the functions under test.
- `src/modules/tasks/domain/index.ts`: provides `CONTACT_ROUTE_SET`.
- `src/types/index.ts`: provides the `TaskSource` enum (`system`, `visitor`).
- `tests/support/callers.ts`: provides `callerAs(role)`, which builds callers for the `moderator`, `support` and `admin` roles.

## Notes
- The module doc states the invariant: an administrator holds every set a task is routed to, so no task is out of reach of the role that sees all.
- Visitor-sourced tasks are visible regardless of the caller's held sets. Only system tasks are gated by route set in these tests.
