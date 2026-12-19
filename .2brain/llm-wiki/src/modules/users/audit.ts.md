---
source: src/modules/users/audit.ts
source_sha256: 1734d3603f383895ddd6c49a8a0c32f23f1e8ea3f202cd4e3ed02048dea4379d
context_sha256: 1b739baec31b82db99572b187e2df76e8ff2e2ac947599d23313f9c865d76f10
generated_at: 2026-12-19T12:22:06.573511+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/audit.ts

## Purpose
Declares the audit action vocabulary owned by the `users` module and registers it into the app-wide `AuditActionMap` type via module augmentation, instead of using a shared enum (rationale lives in `src/modules/account/audit.ts`). Most actions are `admin.`-prefixed because they are admin-facing writes to the user record. What a person does to their own account belongs to `account`'s vocabulary.

## Key elements
- `usersAuditActions` — a `const` object mapping names to action strings:
  - `ADMIN_USER_VIEWED` (`admin.user.viewed`) — staff opened one account's detail, not the list.
  - `ADMIN_USER_CREATED` (`admin.user.created`) and `ADMIN_USER_UPDATED` (`admin.user.updated`).
  - `ADMIN_USER_SOFT_DELETED` (`admin.user.soft_deleted`), `ADMIN_USER_ERASED` (`admin.user.erased`) and `ADMIN_USER_RESTORED` (`admin.user.restored`).
  - `SYSTEM_USER_SOFT_DELETED` (`system.user.soft_deleted`) and `SYSTEM_USER_ERASED` (`system.user.erased`) — the inactivity reaper's deletes.
  - `SYSTEM_USER_DELETION_LOCK_RESTORED` (`system.user.deletion_lock_restored`) — `ops:reapply-erasures` set or cleared an owner's deletion lock on a restored database.
  - `ADMIN_USER_BANNED` (`admin.user.banned`) and `ADMIN_USER_UNBANNED` (`admin.user.unbanned`).
- `declare module '@infrastructure/observability/audit'` — adds `users` to `AuditActionMap`, typed as the union of all values in `usersAuditActions`.

## Relationships
The neighbor files are the users module's controller (`src/modules/users/controllers/get-user.ts`), `src/modules/users/module.ts`, services (`activation`, `create`, `own-account`, `remove`, `update` under `src/modules/users/services/`), and integration tests (`service.test.ts`, `update-audit.test.ts`). The file's own comments name these links:
- `src/modules/users/services/activation.ts`: `deactivate` writes the ban action, not the PUT.
- Augments the audit infrastructure module at `@infrastructure/observability/audit`.

## Notes
- Soft delete and erase are separate actions on purpose. The trail can then show whether an erasure request was actually discharged. Only the hard path scrubs the record. A soft delete is a restore waiting to happen.
- Ban and unban are split from `ADMIN_USER_UPDATED` so history shows whether an account was banned without diffing two revisions of the row.
- Actions the inactivity reaper takes use the `system.` prefix, not `admin.`, because nobody is at the keyboard.
- `src/modules/audit-logs/model.ts` widens `action` to `string` so renaming an action does not invalidate stored history.
- See `docs/modules/users.md#the-pipeline` for more.
