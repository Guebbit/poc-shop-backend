---
source: src/modules/users/model.ts
source_sha256: 42b0f6bf0c9f406587cc8169fd45b0224da129c8b41630a1fc0587a161c4ce79
context_sha256: dda5f71c459747a356f6c7364c5dfe6980644033778ccc5ee7c3f63fef9c03a1
generated_at: 2026-12-14T14:36:00.959776+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/model.ts

## Purpose
Defines the Mongoose schema and TypeScript types for the user record. It is deliberately kept in one file so the password-hash hook stays next to the `select: false` that keeps the hash off every read. The module doc points to `docs/modules/users.md#the-pipeline`.

## Key elements
- **`UserRecord`**: the full shape of a user document. It extends the wire `User` contract, but:
  - `createdAt`, `updatedAt`, `deletedAt`, `purgeAt`, `twoFactorEnabledAt`, `verifiedAt`, `analyticsConsentAt` and `termsAcceptedAt` are redeclared as real `Date`s, because the contract carries ISO strings.
  - `role` is omitted entirely. Roles live only in `@modules/access` membership rows, so nothing here may read or write one. `presentUser` in `./presenter` takes the role as a parameter.
  - It adds fields for account lifecycle, 2FA, session epoch, email change, and OAuth. Examples are `password` (optional, absent for OAuth-only accounts), `deletedBy` (`'reaper' | 'owner'`) with `purgeAt`, `lastActiveAt`, `lastApiKeyUseAt`, `inactivityWarnedAt`, `inactivityMinimisedAt`, `tokensValidAfter`, `mfaFailures`, `mfaTotalFailures`, `mfaLockedUntil`, `twoFactorMethods`, `pendingAuthenticator`, `reauthCode`, `twoFactorBackupCodes` and its salt, `authenticatorEnabledAt`, `oauthAccounts`, `pendingEmail` and `previousEmail`.
- **`DELIVERED_CODE_FIELDS`**: the four field names one delivered code occupies (`codeHash`, `codeExpiresAt`, `codeSentAt`, `codeAttempts`).
- **`DeliveredCodeState`**: the shape of a delivered one-time code in flight (hash, expiry, sent time, attempt count). It is shared by 2FA methods and the step-up `reauthCode`.
- **`DeliveredCodeSlot`**: a discriminated union, `{ kind: 'reauth' }` or `{ kind: 'method'; method }`, that says where a delivered code lives on the account.
- **`TwoFactorMethodRecord`**: one second factor, either armed or pending. It extends `DeliveredCodeState` and adds `method`, `enrolledAt`, `secret` and `lastUsedStep`. A missing `enrolledAt` means setup was never confirmed, so login ignores the entry.
- **`PendingAuthenticator`**: a replacement authenticator app waiting for confirmation, with its own `_id`, encrypted `secret` and `startedAt`. The old app keeps working until `swapAuthenticator` swaps the new one in.
- **`MfaReservation`**: the result of `reserveMfaAttempt`. `reserved` says whether a code may be compared. `lockedNow` is true for the single reservation that tripped the lock.
- **`OAuthAccount`**: a linked provider identity (`provider`, `providerId`, `connectedAt`). `providerId`, not email, is the identity key.
- **`UserDocument`**: `UserRecord` combined with Mongoose `Document`. The visible content ends partway through this interface.

The imports show that the file also builds the Mongoose model from `model`, `Schema` and `Model`. That part is beyond the visible content.

## Relationships
- Imports `hashPassword` from `./password-hash`.
- Imports `localeConfig` from `src/infrastructure/i18n/config.ts` and `canonicalLocaleSetter` from `src/infrastructure/i18n/index.ts`, for locale handling.
- Imports `revisionPlugin` from `src/infrastructure/persistence/revision-plugin.ts` and `applySerialization` from `src/infrastructure/persistence/serialize.ts`.
- Imports the `User` type from `@types`.
- `src/modules/account/services/oauth.ts` is documented as the only writer of `oauthAccounts`, and its signup branch creates OAuth-only accounts without a password.
- `src/modules/account/services/email-change.ts` is a graph neighbor. The field docs for `pendingEmail` and `previousEmail` describe the email-change flow (`applyEmailChange`, a one-time undo token) but do not name this file.
- Other `src/modules/account/services/*` neighbors (login, logout, password reset, password reset request, account deletion, deletion sign-in, caller) appear in the graph. The visible content does not show their interactions.
- Other code referenced in comments:
  - `reap:inactive-accounts` stamps the inactivity fields.
  - `./repository`'s `LAST_ACTIVE_EXPR` reads `lastActiveAt`, `lastApiKeyUseAt` and `createdAt`.
  - `account/two-factor/*` owns the rules for delivered codes, TOTP and backup codes.
  - A `reauth` service in the account module uses `reauthCode`.

## Notes
- Several fields (`pendingEmail`, `previousEmail`, and `password` by the same reasoning) are `select: false` and never reach the wire.
- `reauthCode` is kept apart from `twoFactorMethods` on purpose. It is not a factor: it never arms, never challenges a login, and is gone once spent.
- `deletedBy: 'reaper'` marks the only soft deletes that the reaper's hard-delete stage may erase. `purgeAt` is stored rather than derived, so changing the grace setting never moves a date already promised.
- `authenticatorEnabledAt` is set only for a TOTP factor. Staff access is gated on it, because an emailed code does not count as a second factor for roles that read customer data.
- `tokensValidAfter` is the session epoch. Tokens whose `auth_time` is older are refused.
