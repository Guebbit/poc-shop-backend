---
source: src/modules/users/friends/account.ts
source_sha256: d2fd65cff789842df19be89bcca9b53f173ec68ed260720245c2b7b1dd2d9a34
context_sha256: 8e2153a5740aee2c860a1d7d3c4008e08757b82906a2a9467341a7ee401f5139
generated_at: 2026-12-14T14:35:22.922275+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/friends/account.ts

## Purpose
Defines the `users` module's "friend" door for the `account` module: a single object, `accountUserService`, that bundles every User-document operation `account` needs to authenticate, register, verify, apply 2FA, change and erase users. The functions it exposes do no checks of their own; they trust that `account` has already verified the caller.

## Key elements
- **`accountUserService`** (the only export): a plain object that re-exports functions from `users` internals under one namespace. Marked `@internal`, friend-only to `account`.
  - **Reads/lookups:** `getById`, `findByEmail`, `findAuthenticatableById`, `findByIdWithCredentials`, `findForLogin`, `findByOAuthIdentity`, `findByIdWithPendingEmail`, `emailTaken`, `emailOrPendingEmailTaken`.
  - **Registration and OAuth:** `registerSelfService`, `registerFromOAuth`, `buildSignupDecoy`, `linkOAuthAccount`, `unlinkOAuthAccount`.
  - **Own-account lifecycle:** `updateOwnProfile`, `scheduleOwnDeletion`, `restoreOwnAccount`, `softDeleteInactive`, `eraseInactive`, `eraseScheduledDeletion`, `eraseAgain`, `restoreDeletionState`, `findDueScheduledDeletions`.
  - **Credentials and email:** `setPassword`, `markSessionsEnded`, `markEmailVerified`, `applyEmailChange`, `restorePreviousEmail`, `cancelPendingEmail`, `setPendingEmail`, `clearLapsedPreviousEmail`, `bumpSessionEpoch`, `touchLastActive`, `markInactivityWarned`.
  - **2FA and MFA:** `persistTwoFactorMethods`, `persistTwoFactorWrite`, `writeTwoFactorOutcome`, `adoptTwoFactorOutcome`, `setPendingAuthenticator`, `swapAuthenticator`, `armReauthCode`, `spendDeliveredCode`, `recordDeliveredMiss`, `clearDeliveredCode`, `reserveMfaAttempt`, `countFactorMiss`, `resetMfaAttempts`, `claimTotpStep`, `spendBackupCode`, `reencryptTwoFactorSecrets`.
  - **Inactivity reaper:** `findInactiveUnwarned`, `minimiseInactiveBefore`, `findWarnedStillInactive`, `findReaperSoftDeletedPastGrace`.
  - **Other:** `userAuditChanges`, `enqueueIfPending`, `hashPasswordSync`, `verifyPassword`.
  - **Renamed members:** `purgeHeldJobsOf` is `deleteJobsMentioning` from `@infrastructure/persistence/job-store`; `toAccount` is `presentAccount` from `../presenter`.

## Relationships
- **`src/infrastructure/persistence/job-store.ts`**: supplies `deleteJobsMentioning`, exposed here as `purgeHeldJobsOf`. This is the only neighbor the file imports directly.
- **The `account` module** (controllers `delete-account`, `post-signup`, `update-account`; `module.ts`; services `account-deletion`, `caller`, `email-change`, `erasure-ledger`, `export-job`, `export`, `login`, `logout`, `oauth`, `password-reset-request`): the intended consumers. The file header says `account` is the one module allowed to import this object (enforced by lint). Which neighbor calls which member is not visible in this file.
- **Internal `users` services** (`../services/*`, `../presenter`, `../password-hash`): the sources of every re-exported function.

## Notes
- **Do not spread** the object into another. The source comment says a spread copies the functions at load time, so `jest.spyOn` on one object would no longer reach the other.
- **Spying:** tests should spy on this object, because it is what the code under test imports.
- `getById`, `findAuthenticatableById` and `toAccount` are the same functions as on the public `userService`, under a second name.
- `account` may not import `userService`, and no barrel may publish this object.
- `toAccount` is deliberately not on the barrel, so the friend reaches the presenter only through here.
