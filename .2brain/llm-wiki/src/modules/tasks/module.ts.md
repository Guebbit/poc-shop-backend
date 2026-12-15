---
source: src/modules/tasks/module.ts
source_sha256: 94214e096214729d9832bded13fbf772991288f404af738daab43847c420f660
context_sha256: 9a4c8438c89a22d7f4f7e24c9d2909e25a0b5f4c642d280d22b0552343c42425
generated_at: 2026-12-14T14:23:45.967246+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/module.ts

## Purpose
Manifest entry for the `tasks` module, which handles contact requests: anyone can file one, and admins read and triage them. It declares to the kernel registry what the module mounts, configures, schedules, exports/erases as personal data, and subscribes to. It also wires up the system tasks opened and closed in response to other modules' events.

## Key elements
- **Default export** (`satisfies AppModule`): the module manifest, named `tasks`. Its fields are:
  - `mounts`: mounts the `router` from `./routes` at `/tasks`.
  - `config`: `[tasksConfig.slice]`.
  - `rateLimits`: `tasksRateLimits`, the contact-form budgets.
  - `jobs`: `tasksJobs`.
  - `staffReadPurposes`: maps `tasksAuditActions.ADMIN_TASK_VIEWED` to the purpose string `'handling your request'`.
  - `personalData`: two sections, described below.
  - `subscribe`: registers domain-event handlers.
  - `locales` and `templates`: the `locales` and `templates` directories next to the file.
- **`personalData` section `tasks`**: `collect` calls `taskService.findOwnTasksForExport(subject)` and always returns an array. `erase` calls `taskService.eraseOwnTasks(subject, session)`.
- **`personalData` section `systemTasks`**: `collect` calls `taskService.findSystemTasksForExport(subject)`, covering tasks the system opened about the person, with staff ids withheld. It has no `erase` of its own.
- **`subscribe`**: uses `onDomainEvent` to bind `systemTasks.onExportFailed` to `ACCOUNT_EXPORT_FAILED` and `systemTasks.onExportReady` to `ACCOUNT_EXPORT_READY`.

## Relationships
- `@kernel/registry`: supplies the `AppModule` type that the manifest must satisfy.
- `@kernel/events`: supplies `onDomainEvent`, used in `subscribe`.
- `@modules/account` (`index.ts`): supplies the `ACCOUNT_EXPORT_FAILED` and `ACCOUNT_EXPORT_READY` event constants this module listens for.
- `./routes`, `./jobs`, `./rate-limits`, `./config` and `./audit`: supply the router, jobs, rate limits, config slice and audit action constants plugged into the manifest.
- `./services` (`taskService`) and `./services/system` (`systemTasks`): supply the export/erase operations and the event handlers.
- `src/modules/tasks/tests/integration/export.test.ts` and `ownership.test.ts`: integration tests for the export and ownership behavior this manifest wires up.

## Notes
- Erasure of system tasks is handled by the `tasks` section's `erase` hook, which owns the whole collection. The `systemTasks` section has none.
- The `tasks` `erase` hook runs only inside the hard-delete transaction, never at the reversible lock.
- The module announces `task.opened` and `task.assigned`, and the `notifications` module does the telling. Neither the announcing code nor the event names appear in this file.
- Messages sent while signed in record the sender's account. Anonymous ones record only the typed address. Export and erasure cover both (see `./domain/ownership`).
