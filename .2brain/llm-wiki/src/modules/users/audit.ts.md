---
source: src/modules/users/audit.ts
<<<<<<< HEAD
source_sha256: 1734d3603f383895ddd6c49a8a0c32f23f1e8ea3f202cd4e3ed02048dea4379d
context_sha256: 1b739baec31b82db99572b187e2df76e8ff2e2ac947599d23313f9c865d76f10
generated_at: 2026-12-15T06:32:25.072408+00:00
=======
generated_at: 2026-12-19T06:23:24.240754+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/audit.ts

## Purpose
<<<<<<< HEAD
Declares the audit action vocabulary owned by the `users` module and registers it into the app-wide `AuditActionMap` type by module augmentation, instead of using a shared enum. Most actions are prefixed `admin.` because they are admin-facing writes to the user record. Actions a person takes on their own account belong to the `account` module's vocabulary.

## Key elements
- `usersAuditActions`: a `const` object mapping action keys to dotted string values.
  - **Admin actions**
    - `ADMIN_USER_VIEWED` (`admin.user.viewed`): staff opened one account's detail. It covers the personal-data read, not the list view.
    - `ADMIN_USER_CREATED` (`admin.user.created`)
    - `ADMIN_USER_UPDATED` (`admin.user.updated`)
    - `ADMIN_USER_SOFT_DELETED` (`admin.user.soft_deleted`)
    - `ADMIN_USER_ERASED` (`admin.user.erased`)
    - `ADMIN_USER_RESTORED` (`admin.user.restored`)
    - `ADMIN_USER_BANNED` (`admin.user.banned`)
    - `ADMIN_USER_UNBANNED` (`admin.user.unbanned`)
  - **System actions**
    - `SYSTEM_USER_SOFT_DELETED` (`system.user.soft_deleted`): the inactivity reaper's soft delete.
    - `SYSTEM_USER_ERASED` (`system.user.erased`): the inactivity reaper's hard delete. It is not `admin.*` because nobody is at the keyboard.
    - `SYSTEM_USER_DELETION_LOCK_RESTORED` (`system.user.deletion_lock_restored`): `ops:reapply-erasures` set or cleared an owner's deletion lock on a restored database.
- `declare module '@infrastructure/observability/audit'`: adds `users` to `AuditActionMap`. Its type is the union of all values in `usersAuditActions`.

## Relationships
- **Augments** `@infrastructure/observability/audit`, extending `AuditActionMap`.
- **Neighbors in the same module**: `src/modules/users/controllers/get-user.ts`, `src/modules/users/services/create.ts`, `src/modules/users/services/update.ts`, `src/modules/users/services/remove.ts`, `src/modules/users/services/activation.ts`, `src/modules/users/services/own-account.ts` and `src/modules/users/module.ts` sit around this file in the dependency graph. The file itself confirms only that `src/modules/users/services/activation.ts` (`deactivate`) writes `ADMIN_USER_BANNED`.
- **Tests**: `src/modules/users/tests/integration/service.test.ts` and `src/modules/users/tests/integration/update-audit.test.ts` are neighbors in the graph.

## Notes
- Hard and soft deletes are separate actions on purpose. `ADMIN_USER_ERASED` lets the trail answer whether an erasure request was actually discharged. Only the hard path scrubs the record, and a soft delete is "a restore waiting to happen".
- A ban is its own action, written by `deactivate`, not by the PUT. This keeps ban history readable without diffing two revisions of the row.
- The audit-logs model types `action` as a widened `string`, so renaming an action does not invalidate stored history.
- The object is `as const`, so the augmented type is a literal string union, not `string`.
=======
Declares the audit action vocabulary owned by the `users` module and registers it into the app-wide `AuditActionMap` type via module augmentation, instead of a shared enum. Most actions are `admin.*` because they are admin-facing writes to the user record. A person acting on their own account falls under the `account` module's vocabulary.

## Key elements
- `usersAuditActions` — a `const` object mapping action keys to string values:
  - `ADMIN_USER_VIEWED` (`admin.user.viewed`) — staff opened one account's detail, not the list.
  - `ADMIN_USER_CREATED` (`admin.user.created`)
  - `ADMIN_USER_UPDATED` (`admin.user.updated`)
  - `ADMIN_USER_SOFT_DELETED` (`admin.user.soft_deleted`)
  - `ADMIN_USER_ERASED` (`admin.user.erased`) — hard delete. It is separate from soft delete so the trail can show whether an erasure request was discharged.
  - `ADMIN_USER_RESTORED` (`admin.user.restored`)
  - `ADMIN_USER_BANNED` (`admin.user.banned`) and `ADMIN_USER_UNBANNED` (`admin.user.unbanned`) — written by `deactivate` in `src/modules/users/services/activation.ts`, not by the PUT.
  - `SYSTEM_USER_SOFT_DELETED` (`system.user.soft_deleted`) and `SYSTEM_USER_ERASED` (`system.user.erased`) — the inactivity reaper's soft and hard deletes.
  - `SYSTEM_USER_DELETION_LOCK_RESTORED` (`system.user.deletion_lock_restored`) — `ops:reapply-erasures` set or cleared an owner's deletion lock on a restored database.
- `declare module '@infrastructure/observability/audit'` — adds `users` to `AuditActionMap`, typed as the union of the values of `usersAuditActions`.

## Relationships
- `src/modules/users/services/activation.ts` (`deactivate`) is the one neighbor this file names as a writer, for the ban action.
- Other neighbors (`src/modules/users/services/create.ts`, `update.ts`, `remove.ts`, `own-account.ts`, `src/modules/users/controllers/get-user.ts`, `src/modules/users/module.ts`) and the integration tests (`service.test.ts`, `update-audit.test.ts`) sit in the same module. The file does not show how they use these actions.
- `@infrastructure/observability/audit` is the augmented module.

## Notes
- The comments say `audit-logs/model.ts` types `action` as a widened `string`. Because of that, renaming a value here does not invalidate stored history.
- The comments point to `modules/account/audit.ts` for why actions are declared by augmentation rather than a shared enum.
- Actions emitted by the system (the reaper, ops tooling) use the `system.` prefix rather than `admin.`, since no person is acting.
- Further reading is at `docs/modules/users.md#the-pipeline`.
>>>>>>> core
