---
source: src/modules/tasks/module.ts
generated_at: 2026-12-19T12:15:07.243211+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/module.ts

## Purpose
Manifest entry for the `tasks` module, which handles contact requests. Anyone may file one, and admins read and triage them. A message sent while signed in records the sender's account. An anonymous one records only the typed address. The module announces `task.opened` and `task.assigned`, and the `notifications` module does the telling. The file wires the module's routes, config, jobs, rate limits and personal-data hooks into the kernel.

## Key elements
- **Default export**: an object that `satisfies AppModule`, named `tasks`.
  - `mounts`: mounts the `router` from `./routes` at `/tasks`.
  - `config`: registers `tasksConfig.slice`.
  - `rateLimits`: `tasksRateLimits`, the contact-form budgets.
  - `jobs`: `tasksJobs`.
  - `staffReadPurposes`: maps the `ADMIN_TASK_VIEWED` audit action to the purpose string "handling your request".
  - `personalData`: two sections, described below.
  - `locales` and `templates`: point to the `locales` and `templates` directories next to the file, resolved with `__dirname`.
- **`personalData` section `tasks`**:
  - `collect` calls `taskService.findOwnTasksForExport(subject)`. It always returns an array, because the section is required by the contract.
  - `erase` calls `taskService.eraseOwnTasks(subject, session)`. It runs only inside the hard-delete transaction, never at the reversible lock.
- **`personalData` section `systemTasks`**:
  - `collect` calls `taskService.findSystemTasksForExport(subject)`. This covers tasks the system opened about the person, with staff ids withheld.
  - It has no `erase` hook. The `tasks` section's hook erases these too, because it owns the whole collection.

## Relationships
- **`src/kernel/registry.ts`**: supplies the `AppModule` type that the manifest must satisfy.
- **`src/modules/tasks/routes.ts`, `jobs.ts`, `rate-limits.ts`, `config.ts`, `audit.ts`, `services/index.ts`**: this file imports `router`, `tasksJobs`, `tasksRateLimits`, `tasksConfig`, `tasksAuditActions` and `taskService` from them and wires them into the manifest.
- **`src/modules/tasks/tests/integration/export.test.ts` and `src/modules/tasks/tests/integration/ownership.test.ts`**: neighbors in the graph. They are likely to cover the export and erasure behavior defined here, but the file doesn't say so.
- **`src/modules/account-tasks/module.ts`, `src/modules/shop-tasks/module.ts`, `src/modules/users/module.ts`, `src/modules/zammad/module.ts` and `src/modules/zammad/alerts.yaml`**: graph neighbors. The file's code doesn't reference them directly, so the nature of the links isn't visible here.

## Notes
- The ownership rules that the export and erasure follow live in `./domain/ownership`. This file only delegates to `taskService`.
- Further documentation is at `docs/modules/tasks.md#its-neighbourhood`.
