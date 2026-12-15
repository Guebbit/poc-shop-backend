---
source: tests/integration/ops-task-overdue-job.test.ts
source_sha256: 9b6abe13dbeaed39f487512585513a832f454fd6403cfb6fc22eee590b4d5dc4
context_sha256: b8620eecd0012ab759a9c2b08df4d00b828f947355454e6c4bdee72a6a92e732
generated_at: 2026-12-14T15:44:35.228210+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/ops-task-overdue-job.test.ts

## Purpose
Integration test that runs the tasks module's overdue sweep the way `npm run job` does. The test registers nothing itself. It relies only on what `prepareJob` installs and `runJobWork` settles. The module doc says that a sweep run without the app's boot stamps its tasks and tells nobody. The test checks that the job runner's own preparation wires up the listeners that produce staff notifications.

## Key elements
- `setupTestDb()`: sets up the test database for the suite.
- `beforeEach` / `afterEach` calling `resetDomainEvents()`: clear all domain-event listeners, so only the runner's own preparation can register them.
- Test "tells the staff who work the task":
  - Creates an admin user with an authenticator enabled.
  - Creates a system task and backdates its due date by 2.
  - Runs `prepareJob()` then `runJobWork(job)`, where `job` is the first entry of `tasksJobs`.
  - Asserts the admin's visible notifications include `notifications.staff.task-overdue`.
- Test "also tells them a task is three days from its deadline":
  - Same setup, but uses `giveLife(id, 2, 10)` on the task instead of backdating it.
  - Asserts the admin's visible notifications include `notifications.staff.task-due-soon`.
- Both tests read notifications through `notificationsService.listVisible`. The caller is `callerInScope(...)` over `asRole('admin', admin.id)` with `tenantId: DEPLOYMENT_TENANT_ID`, scope `'tenant'`.

## Relationships
- `scripts/ops/prepare-job.ts`: supplies `prepareJob` and `runJobWork`, the code under test. They mirror the `npm run job` path.
- `src/modules/tasks/jobs.ts`: supplies `tasksJobs`. The first job is the overdue sweep that gets run.
- `src/modules/tasks/tests/factories.ts`: supplies `createSystemTask`, `backdateDue` and `giveLife`, which build the task fixtures.
- `src/modules/users/tests/factories.ts`: supplies `createUser`, used to create the admin recipient.
- `src/modules/notifications/services/index.ts`: supplies `notificationsService`, whose `listVisible` method is used to read the resulting notifications.
- `src/kernel/events.ts`: supplies `resetDomainEvents`, used for listener isolation.
- `src/kernel/access/tenant.ts`: supplies `DEPLOYMENT_TENANT_ID`, used in the caller's tenant.
- `src/kernel/permissions.ts`: supplies `callerInScope`, used to scope the caller.
- `tests/support/callers.ts`: supplies `asRole`, used to build the admin caller.
- `tests/support/setup-test-db.ts`: supplies `setupTestDb`, the database setup.

## Notes
- The tests take `tasksJobs[0]` by destructuring, so they assume the overdue/due-soon sweep is the first job in that list.
- Both tests call `prepareJob()` after `resetDomainEvents()`, so any notification can only have come from listeners the runner installed.
- The admin is created with `authenticatorEnabledAt` set. The file does not say why this is needed.
