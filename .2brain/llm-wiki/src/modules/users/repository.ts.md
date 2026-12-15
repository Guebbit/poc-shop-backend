---
source: src/modules/users/repository.ts
source_sha256: ca6f569c9df652d9b2e83a2adde21e595bcacec54089df94ab7cc3f4ab0c7e7c
context_sha256: 6a8a906ab8c7746bd9f4923c26920a623f840b7c0d47ccb6a2d1c677204ef657
generated_at: 2026-12-14T14:37:24.883423+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/users/repository.ts

## Purpose
The persistence layer for the user collection. It builds the standard CRUD repository from the shared factory, then adds the credential, token, 2FA, OAuth, sign-in and inactivity operations that the `account` module needs. The `userRepository` type is written out by hand because Mongoose's generics are too large for TypeScript to infer at an export boundary (TS7056).

## Key elements
- **`userRepository`**: the exported `Repository<UserDocument, UserWire>` plus extra methods. The visible ones are grouped below.
  - **Credential reads**: `findByIdWithCredentials`, `findOneWithCredentials`, `findByIdWithPendingEmail` and `findByIdWithEmailsInFlight` re-select the `select: false` fields.
  - **Email and sign-in lookups**: `emailTaken`, `emailOrPendingEmailTaken`, `findAuthenticatableById`, `findForSignInByEmail` and `findForSignInByOAuthIdentity`. There is also `findStaffContacts` and `clearLapsedPreviousEmail`.
  - **OAuth**: `linkOAuthAccount` and `unlinkOAuthAccount`.
  - **MFA and 2FA**:
    - Wrong-code window: `reserveMfaAttempt` (takes an `MfaLockPolicy`), `countFactorMiss` and `resetMfaAttempts`.
    - TOTP: `claimTotpStep`, `setPendingAuthenticator` and `swapAuthenticator`.
    - Other 2FA writes: `spendBackupCode` and `writeTwoFactor`.
    - Session: `bumpSessionEpoch`.
  - **Delivered codes**: `spendDeliveredCode`, `recordDeliveredMiss` and `armReauthCode` cover step-up (`reauthCode`) codes and per-method codes.
  - **Image and save**: `writebackImage` (an `ImageWriteback`) and `saveWithoutEdit`.
  - **Activity and inactivity**: `touchLastActive`, `touchApiKeyUse`, `markInactivityMinimised` and `markInactivityWarned`. The `findInactiveUnminimised`, `findInactiveUnwarned` and `findWarnedStillInactive` finders are also declared, and the prompt shows more after those.
  - **Generic extras**: `reencrypt` and `updateMany`.
- **`ACTIVITY_THROTTLE_MS`**: exported constant equal to `DAY_MS`. It is the throttle for the daily activity stamp, and the service that skips a `touchApiKeyUse` query reads the same value.
- **`MfaLockPolicy`**: exported interface with `maxFailures`, `lockMs` and `lockMaxMs`. `account` passes it on every reservation.
- **`CREDENTIAL_FIELDS`**: the `+field` select string for the credential-bearing fields.
- **`LAST_ACTIVE_EXPR`**: an aggregation `$max` of `lastActiveAt`, `lastApiKeyUseAt` and `createdAt`, shared by the `findInactive*` queries.
- **`NOT_WARNED_THIS_STRETCH`**: an expression that is true when the account was never warned, or has been active since the warning.
- **`stampDaily`**: updates one activity field at most once per throttle window, using `$max` and `timestamps: false`.
- **`codeSlotFilter`, `codeSlotPath`, `clearedCode`**: build the filter, update path and `$unset` document for a delivered-code slot.
- **`TRUSTED_AUTHENTICATABLE_FILTER`, `trustedSignInFilter(now)`**: sign-in filters whose operators are wrapped in `trusted()`. The sign-in filter also admits owner-scheduled deletions still inside their grace period.
- **`writeOptions`, `outcomeOf`**: options for 2FA pipeline writes, and a mapper from the stored state to a `TwoFactorWriteOutcome` (`enabledAt`, `backupCodeSalt`, `backupCodeCount`).

## Relationships
- **`src/infrastructure/persistence/create-repository.ts`**: supplies `createRepository`, `toObjectId` and the `Repository` type that the exported repository is built on.
- **`src/infrastructure/persistence/versioning.ts`**: imports `fencedSave`.
- **`src/infrastructure/persistence/external-key-query.ts`**: imports `EXTERNAL_KEY_QUERY`.
- **`src/infrastructure/persistence/image-writeback.ts` and `src/infrastructure/adapters/image.worker.ts`**: `imageWritebackFor` and the `ImageWriteback` type back `writebackImage`.
- **`src/infrastructure/security/reencrypt.ts`**: supplies `reencryptOf` and the types behind `reencrypt`.
- **`src/domain-primitives/time.ts`**: supplies `DAY_MS`.
- **`src/modules/account/tests/contract/`** tests (api, code-delivery, lifecycle, login-paths, oauth, reauth, two-factor): related through the graph and covering the account flows this repository serves. The visible part of the file does not show how they use it.
- **`scenarios/users.ts`**: related through the graph. The visible part of the file does not show the interaction.

## Notes
- Fields such as `password`, the 2FA secrets, `reauthCode`, `oauthAccounts` and `pendingEmail` are `select: false`. The credential finders are meant to be the only place they are re-selected, so avoid scattered `.select('+password')` calls.
- Activity and 2FA bookkeeping writes use `timestamps: false`, because they are not edits of the account or profile.
- Operators written by this code are wrapped in `trusted()` so they survive query-filter sanitizing.
- 2FA pipeline writes read the document back through a three-field projection, so the outcome needs no second read.
- The file header refers to `docs/modules/users.md#the-pipeline`.
