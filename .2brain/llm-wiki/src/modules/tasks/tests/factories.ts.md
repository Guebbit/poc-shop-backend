---
source: src/modules/tasks/tests/factories.ts
source_sha256: f48eec8ef4fe1c3e535c30437ba9cb244e3da88e3e00a465ed269cebc76d74d7
context_sha256: ca3cf8dd169458426cb36ed124bfac95f9b2dd8d8aed5fdc628452dfecc5344c
generated_at: 2026-12-19T12:15:56.833559+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/factories.ts

## Purpose
Test-only helpers that write and read task documents directly in the test database. They bypass the domain rules a service enforces, so tests can set up states (backdated deadlines, backdated creation, staff-closed tasks) that the normal API doesn't allow.

## Key elements
- `createSystemTask(subjectId?)`: persists an open system task of kind `export_failed`, routed to `UserErasure`. It sets `subjectId` only when one is passed.
- `createSystemTaskAbout(link, subjectId)`: like `createSystemTask`, but the task carries a `link` (`{ type: TaskLinkType; id }`) to a record and a required `subjectId`.
- `backdateDue(id, hoursAgo = 1)`: sets `dueAt` to `hoursAgo` hours before now. A negative value puts it in the future.
- `giveLife(id, dueInDays, lifeDays)`: sets `dueAt` to `dueInDays` from now and `createdAt` to `lifeDays` before that deadline. It passes `overwriteImmutable: true` because Mongoose treats `createdAt` as immutable.
- `closeDirectly(id)`: sets `status` to `resolved` and `resolution` to `staff` straight in storage.
- `findAllTasks()`: returns every task, oldest first by `createdAt`.
- `findTasksOfKind(kind)`: returns the tasks of one `TaskKind`.

## Relationships
- `../repository` (`taskRepository`): `createSystemTask` and `createSystemTaskAbout` create tasks through it.
- `../model` (`taskModel`, `TaskDocument`): the update and find helpers go straight to the model, and `TaskDocument` is the return type.
- `@infrastructure/persistence/create-repository`: supplies `toObjectId`, which converts string account ids.
- `@domain-primitives/time`: supplies `DAY_MS` and `HOUR_MS` for the date arithmetic.
- `@types`: supplies the `TaskKind`, `TaskLinkType`, `TaskResolution`, `TaskSource` and `TaskStatus` enums.
- Consumers: the task API contract test, the shop-tasks integration tests (`tasks`, `delayed`, `erasure`), the notifications tests (`task-alerts`, `task-due-soon`, `task-overdue`), the account-tasks `openings` test, the account `shop` contract test, and the cart and orders tax-rate-missing tests.

## Notes
- The fixture data is fixed. Every system task uses kind `export_failed` and route set `UserErasure`, whatever the consuming test is about.
- `backdateDue` and `giveLife` use `Date.now()`, so the resulting dates depend on when the test runs.
- Despite the name, `giveLife` sets only the deadline and creation time. It doesn't create a task.
