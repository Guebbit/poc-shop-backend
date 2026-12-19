---
source: src/modules/account-tasks/services/tasks.ts
source_sha256: 0d600f050d88273070c93ef473e52d883062a7889db1e9c7b1f51620ea671e28
context_sha256: cfe26fd7f68dc6a14bec5da2e0ec77140bd89ce28a50d94d1302e181747a85af
generated_at: 2026-12-19T11:11:32.876313+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account-tasks/services/tasks.ts

## Purpose
Maps account data-export events to staff to-dos. A failed export opens one to-do per person, and a later ready export closes it. The tasks engine does the writing and deduplication. This file only decides which event means which situation.

## Key elements
- `accountTasks`: the exported handler object, which `module.ts` subscribes.
  - `onExportFailed(payload, meta)`: handles `account.export_failed`. It builds the opening with `exportFailedOpening(payload, new Date())` and adds a `work` link to the user's staff page. It then calls `taskService.openSystemTask(..., meta)`.
  - `onExportReady(payload)`: handles `account.export_ready`. It calls `taskService.clearSystemTasks([TaskKind.export_failed], { type: TaskLinkType.user, id: payload.userId })`, which closes the earlier failure to-do for that user.
- `guarded(name, work)`: a private wrapper that logs a failure with `logger.error` and then rethrows it.
- `STAFF_PAGES`: a private constant. It is the `user` row of the `staffPages` link table, read via `ownLinkRows`/`linkTemplate`. It is the account screen the to-do links to.

## Relationships
- `@modules/tasks` (`taskService`): does the actual opening and clearing of system tasks.
- `../domain` (`exportFailedOpening`): builds the to-do opening from the failed-export payload.
- `@infrastructure/http/frontend-link`: provides `ownLinkRows`, `linkTemplate` and `fillPath`, used to build the staff-page path from `userId`.
- `@kernel/events`: supplies the `DomainEventMap` and `DomainEventMeta` types for the handler signatures.
- `@types`: supplies the `TaskKind` and `TaskLinkType` enums.
- `@infrastructure/adapters/logger`: used to log handler failures.

## Notes
- Handlers rethrow after logging on purpose, so the outbox redelivers the event. A missed open would mean a lost task.
- `onExportReady` takes no `meta`, and it clears by task kind plus user link, so it only affects `export_failed` tasks for that user.
