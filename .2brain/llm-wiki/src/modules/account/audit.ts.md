---
source: src/modules/account/audit.ts
source_sha256: 5a365130f0ec54b28f8a36b007bc643fe4a4596de9e47cb9c5186a1ea8cd23df
context_sha256: 81b91e7b61fac6ffbce5087410b61e3fce6d82450033cf14aafb09aeeeaeb326
generated_at: 2026-12-14T11:26:39.715786+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/audit.ts

## Purpose
Declares the audit action strings the account module emits and registers them with infrastructure's audit action map through a type-only module augmentation. Infrastructure gets the union type without importing upward, and the vocabulary grows with the module that owns it. The strings use an `auth.` prefix instead of `account.` because existing log tooling and alert rules query that prefix.

## Key elements
- `accountAuditActions`: a `const` object mapping event keys (e.g. `AUTH_LOGIN`) to wire strings (e.g. `'auth.login'`). The events fall into these groups:
  - **Sign-up, login and profile:** sign-up, login, profile update.
  - **Passwords:** reset requested and completed, password changed.
  - **Account deletion:** scheduled, canceled and completed, plus `AUTH_ERASURES_REAPPLIED`, the restoration log written by `ops:reapply-erasures`.
  - **Email verification and email change:** verification requested and completed. Email change has requested, completed, canceled, undone and resent.
  - **Tokens and sessions:** token refreshed, refresh-token reuse detected, reauthentication and its code sent, and a one-time token rejected. Logout, logout-all and session revoked also belong here.
  - **Data export:** requested and downloaded.
  - **Two-factor:** setup, enrolled, disabled, code sent, challenge failed and backup codes regenerated.
  - **OAuth:** linked, unlinked and failed.
- `BACKUP_CODE_FACTOR` (`'backup-code'`): the audit metadata value, under the key `factor`, that marks a backup code as the proof behind a sign-in, a re-check or a 2FA change.
- `declare module '@infrastructure/observability/audit'`: adds an `account` entry to `AuditActionMap`. Its type is the union of all values in `accountAuditActions`.

## Relationships
The neighbors listed are the account services and the post-login 2FA controller. They are the places these actions are fired from. The file's own comments tie specific actions to specific flows:
- `src/modules/account/services/account-deletion.ts`, `src/modules/account/services/purge-deletions.ts` and `src/modules/account/services/erasure-ledger.ts`: the deletion actions (scheduled, canceled, completed) and the erasure reapply record.
- `src/modules/account/services/email-change.ts`: the `AUTH_EMAIL_CHANGE_*` actions.
- `src/modules/account/services/refresh.ts`: `AUTH_TOKEN_REFRESHED` and `AUTH_REFRESH_TOKEN_REUSE_DETECTED`. The comment names `rotateRefreshToken` as the function that fires the reuse event.
- `src/modules/account/services/export.ts`: the data export actions.
- `src/modules/account/services/oauth.ts`: the OAuth link, unlink and failure actions.
- `src/modules/account/controllers/post-login-2fa.ts`: the 2FA login actions, such as code sent and challenge failed.
- `src/modules/account/services/reauth.ts`: the reauthentication actions.
- `src/modules/account/services/logout.ts`, `src/modules/account/services/password.ts`, `src/modules/account/services/password-reset.ts`, `src/modules/account/services/password-reset-request.ts`, `src/modules/account/services/profile.ts` and `src/modules/account/services/signup.ts`: the actions matching their names.

The file itself imports nothing. It only augments `@infrastructure/observability/audit`.

## Notes
- Do not rename the wire strings to `account.*`. External log queries and alert rules depend on the `auth.` prefix.
- `BACKUP_CODE_FACTOR` is used under the metadata key `factor`, not `backupCode`, because the audit scrubber redacts any key containing "backupcode".
- Several actions carry meaningful `metadata` fields documented only in the comments. These are `via` on delete canceled, `method` on reauth and 2FA events, `flow` on one-time token rejected, and `reused` on export requested.
- `AUTH_ONE_TIME_TOKEN_REJECTED` deliberately treats unknown and expired tokens the same.
- `AUTH_2FA_CODE_SENT` is called out as the one 2FA action an unauthenticated caller can use to trigger an outbound message. Its failure series is where mail-bombing attempts would show up.
