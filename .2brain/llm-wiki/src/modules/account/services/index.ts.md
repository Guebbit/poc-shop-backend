---
source: src/modules/account/services/index.ts
source_sha256: b4ae8bacfc003ba02d0d462f43218b2deec1392a9b8cfa1d0abf3fbc454d8f29
context_sha256: 9fd777d82d98abeaefe2efe570dcdcea96f2db8f8cfd5ed7601be54be5721fec
generated_at: 2026-12-14T11:37:45.077265+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/index.ts

## Purpose
Barrel and single entry point for the account module's service layer. It gathers the per-flow service files (one file per flow) into two namespace objects, `accountService` and `twoFactorService`. It also re-exports a few constants and error classes. Callers import operations from these two objects, not from the individual flow files.

## Key elements
- **`accountService`**: object that exposes the account operations:
  - Auth and sessions: `signup`, `login`, `logoutEverywhere`, `logoutCurrentSession`, `sessionRevoke`, `sessionsList`, `sessionGet`, `refreshAccessToken`.
  - Reauth: `reauth`, `reauthMethods`, `sendReauthCode`.
  - Password: `validatePasswordChange`, `passwordChangeWithCurrent`, `requestPasswordReset`, `requestAccountSetup`, `completePasswordReset`.
  - Profile and email: `updateProfile`, `getOwnProfile`, `requestEmailChange`, `cancelPendingEmailChange`, and the verification functions (`sendVerificationEmail`, `requestEmailVerification`, `requestEmailVerificationFor`, `resendPendingEmailVerificationFor`, `confirmEmailVerification`, `confirmEmailChange`, `undoEmailChangeByToken`).
  - Deletion and restore: `scheduleAccountDeletion`, `restoreAccountByLink`, `restoreAtSignIn`, `purgeScheduledDeletions`.
  - OAuth: `startOAuthLink`, `recordOAuthFailure`, `listOAuthLinks`, `unlinkOAuthProvider`.
  - Maintenance and reaping: `reapLapsedPreviousEmails`, `reapExpiredExports`, `reapInactiveAccounts`, `reencryptTotpSecrets`, `recordOneTimeTokenRejected`.
  - Mail and public config: `sendAccountMail`, `sessionConfig`, `oauthProviders`.
- **`twoFactorService`**: object for two-factor auth. Enrollment and management: `twoFactorStatus`, `setupTwoFactorMethod`, `sendMethodCode`, `confirmTwoFactorMethod`, `removeTwoFactorMethod`, `disableTwoFactor`, `regenerateBackupCodes`. Login challenge: `sendLoginCode`, `verifyLoginChallenge`.
- **Named re-exports**:
  - Token type constants from `../token-types`: `PASSWORD_RESET_TOKEN_TYPE`, `ACCOUNT_RESTORE_TOKEN_TYPE`, `EMAIL_VERIFY_TOKEN_TYPE`, `EMAIL_CHANGE_TOKEN_TYPE`, `EMAIL_CHANGE_UNDO_TOKEN_TYPE`.
  - `termsVersion` from `../consent-record`.
  - `erasureLedgerRetentionMs` from `../config`.
  - `RESET_REQUEST_SECONDS`, `VERIFY_RESEND_SECONDS`, `amrAfterReauth`.
  - OAuth error classes: `OAuthEmailUnverifiedError`, `OAuthAccountUnverifiedError`, `OAuthAccountUnavailableError`, `OAuthAccountExistsError`, `OAuthIdentityTakenError`, `OAuthLinkExpiredError`.

## Relationships
- **`../config`**: `erasureLedgerRetentionMs` is re-exported from here. The comment says other modules that mirror the erasure ledger should keep their rows for the same window.
- **`../consent-record`**: `termsVersion` is re-exported from here.
- **Controllers** (`../controllers/*`, such as `delete-account`, `get-session`, `get-sessions`, `get-oauth-links` and `post-2fa-backup-codes`): they are the callers of these services. The file doesn't import them. The service-to-operation mapping implies, for example, that session controllers use `sessionsList`/`sessionGet`/`sessionRevoke`, and OAuth controllers use the OAuth operations. This mapping is inferred from names, not shown in this file.
- **`../session/`**: sits below this layer (JWT signing, refresh cookie, shared expiry). Nothing outside the module imports it directly. Access goes through `../index`.
- **`./export` and `./export-job`**: deliberately not part of these objects. Only the export controllers and the module's own wiring file import them directly.
- **`./export-rows`**: published here, only through `reapExpiredExports`. It touches only this module's own store.

## Notes
- The file has two objects because the two groups never call each other. This keeps callers of `accountService.login` from being coupled, in TypeScript, to 2FA.
- Operations are reachable only through the two objects, not as named exports. Constants, error classes and pure helpers are the exception and stay named exports.
- Export data does not reach into sibling modules. Each module declares its own `personalData` section, and the module's wiring file passes in the resolved list.
- The address book is a separate module, `@modules/addresses`, and is not part of `accountService`.
- Layering rationale: `docs/understand/layers.md#layer-stack-inside-one-module`.
