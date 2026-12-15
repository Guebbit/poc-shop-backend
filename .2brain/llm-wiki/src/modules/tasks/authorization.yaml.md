---
source: src/modules/tasks/authorization.yaml
source_sha256: 18d9c3a5a6896cb14a256965f6694a5bf7a30e491c23662c674bf8fec2fee0e2
context_sha256: d960cfedc2284e70acfb2dda0856f3458e861a12e6815bb5ba1165ac5693e676
generated_at: 2026-12-14T14:21:28.476500+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/authorization.yaml

## Purpose
Declares the permission rules and permission sets for the `tasks` module. It defines which actions can be performed on `Task` subjects and bundles them into named sets that can be granted to callers.

## Key elements
- **`rules`** – three tenant-scoped rules on subject `Task` (module `tasks`):
  - `read:Task` – read tasks: contact messages, and system tasks of a permission set the caller holds.
  - `update:Task` – work a task (resolve, mark as spam, reopen, assign, add a note). A system task also needs the task's own permission set.
  - `delete:Task` – remove a task. A system task also needs the task's own permission set.
- **`sets`** – named bundles of rules, referenced as `action:Subject`:
  - `TaskDisplay` – `read:Task`.
  - `TaskManagement` – `update:Task` and `delete:Task`.

## Relationships
- Its neighbor `src/modules/tasks/authorization-roles.yaml` is in the same module. This file defines the rules and sets; the roles file is the related file in the dependency graph. The content here does not show how roles reference these sets.

## Notes
- All rules use `scope: tenant`.
- `TaskManagement` does not include `read:Task`, so read access comes from `TaskDisplay`.
- For system tasks, the `update` and `delete` descriptions say the task's own permission set is also required, in addition to these rules. The enforcement logic is not in this file.
