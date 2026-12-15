---
source: src/modules/tasks/tests/factories.ts
source_sha256: f48eec8ef4fe1c3e535c30437ba9cb244e3da88e3e00a465ed269cebc76d74d7
context_sha256: 5be72af7dc2286fa2cf5f196ded45b631b030d9556fef4a92f827854b9d0c5a5
generated_at: 2026-12-14T14:27:35.978256+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/tests/factories.ts

## Purpose
Test-only helpers that write and read task documents directly in the test database. They create tasks the way a producer would have opened them, bypassing the domain rules a service enforces. They also let tests change task state or timestamps that normal code paths would not allow.

## Key elements
- `createSystemTask(subjectId?)`: persists an open system task of kind `export_failed`, routed to `UserErasure`. It sets a fixed subject, message and `work` value (`users/u1`). If `subjectId` is given, it is stored as an ObjectId.
- `createSystemTaskAbout(link, subjectId)`: persists an open system `export_failed` task routed to `UserErasure`, with a `link` to a record and a required `subjectId`.
- `backdateDue(id, hoursAgo = 1)`: sets `dueAt` to `hoursAgo` hours before now. A negative value leaves the deadline in the future.
- `giveLife(id, dueInDays, lifeDays)`: sets `dueAt` to `dueInDays` from now and `createdAt` to `lifeDays` before that deadline. It uses `overwriteImmutable: true` so Mongoose allows `createdAt` to be changed.
- `closeDirectly(id)`: sets `status` to `resolved` and `resolution` to `staff` straight in storage.
- `findAllTasks()`: returns every task, oldest first by `createdAt`.
- `findTasksOfKind(kind)`: returns the tasks of one `TaskKind`, read straight from storage.

## Relationships
- Uses `taskRepository` (`../repository`) for creating tasks. It uses `taskModel` and the `TaskDocument` type (`../model`) for direct updates and reads.
- Uses `toObjectId` from `src/infrastructure/persistence/create-repository.ts` to convert subject ids.
- Uses `DAY_MS` and `HOUR_MS` from `src/domain-primitives/time.ts` for time arithmetic.
- Imports the task enums (`TaskKind`, `TaskLinkType`, `TaskResolution`, `TaskSource`, `TaskStatus`) from `@types`.
- Used by the tasks tests (contract `api.contract.test.ts`; integration `accepted-response`, `due-soon`, `erasure-notice`). The same graph also links the notifications integration tests (`task-alerts`, `task-due-soon`, `task-overdue`), the shop-tasks integration tests (`delayed`, `erasure`, `tasks`) and `src/modules/account/tests/contract/shop.contract.test.ts`.

## Notes
- Only the two `create*` helpers go through the repository. `backdateDue`, `giveLife`, `closeDirectly` and the `find*` helpers use the Mongoose model directly, so they skip any service-level validation or transitions.
- `giveLife` is the only helper that rewrites `createdAt`, which is otherwise immutable under Mongoose timestamps.
