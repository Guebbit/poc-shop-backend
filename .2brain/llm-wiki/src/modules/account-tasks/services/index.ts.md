---
source: src/modules/account-tasks/services/index.ts
source_sha256: 7c601391d26eb964f3277ccba0914ed61214550f7792c92b0ddc1c6e94716954
context_sha256: ed455dc7f00b4fbeaa79e8d2a7bfaa0dc44afd14ca01e7ce7a812f8a12362781
generated_at: 2026-12-19T11:11:27.538830+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account-tasks/services/index.ts

## Purpose
Barrel file that exposes the account-tasks service as a single object. Per its module doc, it puts the event handlers that `module.ts` subscribes behind one entry point.

## Key elements
- `accountTasksService`: a constant built by spreading the `accountTasks` export from `./tasks`. It is the file's only export and is documented as the service's public surface.

## Relationships
- `src/modules/account-tasks/services/tasks.ts`: provides `accountTasks`, whose members are copied into `accountTasksService`.
- `src/modules/account-tasks/module.ts`: described in the file's doc comment as the subscriber of these event handlers.
- `src/modules/account-tasks/index.ts`: a graph neighbor of this file. The file's content shows no direct interaction with it.

## Notes
- The spread makes a shallow copy taken once, when the module loads. Changes later made to `accountTasks` are not reflected in `accountTasksService`.
- To expose a new handler, add it to `accountTasks` in `tasks.ts`. This file needs no change.
