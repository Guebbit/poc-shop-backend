---
source: src/modules/tasks/authorization.yaml
source_sha256: 18d9c3a5a6896cb14a256965f6694a5bf7a30e491c23662c674bf8fec2fee0e2
context_sha256: c9089e964fb26e4cc3e0ce3647f1ebe99052d21c6feaa0decf446a98ab7547db
generated_at: 2026-12-19T12:13:50.247426+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/tasks/authorization.yaml

## Purpose
Declares the authorization rules and rule sets for the `tasks` module. Rules define the permitted actions on the `Task` subject. Sets bundle those rules into named permissions that can be granted.

## Key elements
- **`rules`**: three rules on subject `Task`, all with `module: tasks` and `scope: tenant`:
  - `read`: read tasks, meaning contact messages and the system tasks of a permission set the caller holds.
  - `update`: work a task (resolve, mark as spam, reopen, assign, add a note). A system task also needs the task's own permission set.
  - `delete`: remove a task. A system task also needs the task's own permission set.
- **`sets`**: two named sets, each with `module: tasks`:
  - `TaskDisplay`: contains `read:Task`.
  - `TaskManagement`: contains `update:Task` and `delete:Task`.

## Relationships
- `authorization-roles.yaml` is in the same module's authorization config. It is the likely place where roles reference these sets. That is inferred from the file names, since its content isn't shown here.
- `openapi.yaml` is the module's API spec. Its connection to these rules isn't visible from this file.

## Notes
- Rules are written as `action:Subject` (for example `read:Task`) when referenced from a set.
- For system tasks, the `update` and `delete` descriptions say the rule alone isn't enough. The caller also needs the permission set that the task belongs to. The check that enforces this isn't in this file.
- `TaskManagement` doesn't include `read`. Per the descriptions, `TaskDisplay` is the set that grants it.
