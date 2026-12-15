---
source: src/modules/users/audit.ts
generated_at: 2026-12-14T14:33:01.829105+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/audit.ts

## Purpose
Declares the audit action vocabulary owned by the `users` module and registers it into the app-wide audit type system via module augmentation, instead of using a shared enum. Most actions are prefixed `admin.` because they are admin-facing writes to the user record. Actions a person performs on their own account belong to the `account` module's vocabulary.

## Key elements
- `usersAuditActions` — a `const` object mapping action constants to string values:
  - `ADMIN_USER_VIEWED` (`admin.user.viewed`) — staff opened one account's detail, not the list.
  - `ADMIN_USER_CREATED` / `ADMIN_USER_UPDATED` — create and update by staff.
  - `ADMIN_USER_SOFT_DELETED` / `ADMIN_USER_ERASED` / `ADMIN_USER_RESTORED` — soft delete, hard delete (erasure), and restore.
  - `ADMIN_USER_BANNED` / `ADMIN_USER_UNBANNED` — ban and unban, recorded as their own actions.
  - `SYSTEM_USER_SOFT_DELETED` / `SYSTEM_USER_ERASED` — the inactivity reaper's soft and hard deletes.
  - `SYSTEM_USER_DELETION_LOCK_RESTORED` — `ops:reapply-erasures` set or cleared an owner's deletion lock on a restored database.
- `AuditActionMap` augmentation — a `declare module '@infrastructure/observability/audit'` block that adds a `users` key. Its type is the union of all `usersAuditActions` values.

## Relationships
- `src/modules/users/services/activation.ts` — per the comments, `deactivate` writes the ban action, not the PUT.
- Likely consumers — `src/modules/users/services/create.ts`, `update.ts`, `remove.ts`, `own-account.ts`, and `src/modules/users/controllers/get-user.ts` are graph neighbors. The file's comments don't show which action each one emits, so check them directly.
- `@infrastructure/observability/audit` — the module whose `AuditActionMap` interface this file extends.
- `src/modules/users/tests/integration/update-audit.test.ts` and `src/modules/users/tests/integration/service.test.ts` — neighbors, probably covering the audit behavior.

## Notes
- Hard erase and soft delete have separate actions so the trail can show whether an erasure request was actually discharged. Only the hard path scrubs the record. A soft delete is "a restore waiting to happen".
- `ban` is separate from `ADMIN_USER_UPDATED` so history can answer "was this account banned" without diffing row revisions.
- Automated actions use the `system.` prefix, not `admin.`, because nobody is at the keyboard.
- The comments say the audit-log model types `action` as a widened `string`, so renaming an action does not invalidate stored history.
- The comments point to another module's `audit.ts` (`modules/account/audit.ts`) for why augmentation is used instead of a shared enum.
- Further docs: `docs/modules/users.md#the-pipeline`.
