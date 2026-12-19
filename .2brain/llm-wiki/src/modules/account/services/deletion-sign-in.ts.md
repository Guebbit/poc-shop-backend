---
source: src/modules/account/services/deletion-sign-in.ts
<<<<<<< HEAD
source_sha256: 74f076968f42841a89d5afd04313b48721d6c78c8735dee8fae98af4b1c671d2
context_sha256: 9bce87d8071b4bfd01e90d3b1876bda4369a057d99a2df594a87739d568f002e
generated_at: 2026-12-14T11:36:20.013677+00:00
=======
generated_at: 2026-12-19T06:18:16.520617+00:00
>>>>>>> core
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/deletion-sign-in.ts

## Purpose
<<<<<<< HEAD
Handles the sign-in side of the account-deletion grace period. When an account whose owner scheduled its erasure logs in, no session is issued. Instead, the login returns a "claim check" (a restore challenge token). Redeeming it at `POST /account/login/restore` cancels the deletion and lets the caller start the session.

## Key elements
- **`buildDeletionPending(user, amr)`**: Issues a `DELETION_RESTORE_TOKEN_TYPE` token through `issueToken`. The token lives for `MFA_CHALLENGE_TTL_MS` and stores the `amr`. It returns a `DeletionPending` body with `deletionPending: true`, `challenge`, `expiresAt` and `purgeAt` (ISO strings). It is marked `@internal` and is meant to be called only by the login doors. It is called after every factor has passed, so the second factor is asked only once.
- **`RestoredSignIn`**: The interface a successful redemption returns: `{ user, amr }`.
- **`restoreAtSignIn(challenge, context)`**: The exported handler logic for `POST /account/login/restore`. It looks up a live token entry with `findLiveTokenEntry`, then redeems it. Database errors are mapped through `rejectDatabaseEnvelope('auth', error)`.
- **`redeem` (private)**: Refuses with a 401 (`account.login.restore-challenge-invalid`) if there is no live entry, no stored `amr`, or the user is no longer `isRestorable`. Otherwise it calls `spendThen` with `restoreWrites(user, new Date())`. If the spend succeeded, it runs `finishRestore(user, 'sign-in', context)` and returns `generateSuccess({ user, amr })`. If not, it returns the same 401.

## Relationships
- **`src/modules/account/services/account-deletion.ts`**: Supplies `restoreWrites` and `finishRestore`, which do the actual restore.
- **`src/modules/account/services/tokens.ts`**: Supplies `issueToken`, `findLiveTokenEntry` and `spendThen`.
- **`src/modules/account/services/two-factor-challenge.ts`**: Supplies `MFA_CHALLENGE_TTL_MS`, which sets the claim check's lifetime.
- **`src/modules/account/token-types.ts`**: Supplies `DELETION_RESTORE_TOKEN_TYPE`.
- **`src/modules/users/index.ts`** (and `src/modules/users/authenticatable.ts`): Supplies `isRestorable` and the `UserDocument` type.
- **`src/infrastructure/http/response.ts`**: Supplies `generateReject` and `generateSuccess`.
- **`src/infrastructure/http/errors.ts`**: Supplies `rejectDatabaseEnvelope`.
- **`src/infrastructure/i18n/index.ts`**: Supplies `t` for the refusal message.
- **Controllers** (`src/modules/account/controllers/post-login.ts`, `post-login-2fa.ts`, `get-oauth-callback.ts`): These are graph neighbors and the likely login doors that use this module. Only the file's own docs say that the login doors call `buildDeletionPending`.
- **`src/modules/account/services/index.ts`**: A graph neighbor. `buildDeletionPending` is documented as kept off `accountService`.

## Notes
- Every refusal returns the same 401. This covers unknown, expired and already-spent tokens, and accounts whose grace period has ended.
- The token spend and the restore writes happen in one transaction. If the write fails, the spend rolls back and the claim check stays usable for a retry. Only the request whose own write removed the token may restore.
- `restoreAtSignIn` returns the user and `amr` and does not create the session. The caller mints it.
- `purgeAt` falls back to `new Date()` only to satisfy the optional schema type. `isRestorable` guarantees it is set.
=======
Handles the sign-in side of the account-deletion grace period. When an account whose owner scheduled erasure signs in, it gets no session. It gets a "claim check" (a restore challenge token). Redeeming that token at `POST /account/login/restore` cancels the deletion and yields the data needed to start the session.

## Key elements
- **`buildDeletionPending(user, amr)`** issues a `DELETION_RESTORE_TOKEN_TYPE` token through `issueToken`. The token lives for `MFA_CHALLENGE_TTL_MS` and carries the `amr` (how the sign-in was proven). It returns a `DeletionPending` body with `deletionPending: true`, `challenge`, `expiresAt` and `purgeAt`. It is marked `@internal`: it mints a claim check without a password, so only the login doors may call it, and it is kept off `accountService`.
- **`RestoredSignIn`** is the interface `{ user, amr }` returned on a successful redemption.
- **`restoreAtSignIn(challenge, context)`** is the exported entry point for `POST /account/login/restore`. It looks up the live token with `findLiveTokenEntry` and passes the result to the private `redeem`. Database errors are mapped through `rejectDatabaseEnvelope('auth', error)`.
- **`redeem`** (private) checks that the token entry exists, has an `amr`, and that the user is still `isRestorable`. It then calls `spendThen` with `restoreWrites(user, new Date())`, so the token spend and the restore writes run together. If the spend succeeds, it runs `finishRestore(user, 'sign-in', context)` and returns `generateSuccess({ user, amr })`.

## Relationships
- **`./account-deletion`** supplies `restoreWrites` and `finishRestore`, which do the actual restore work.
- **`./tokens`** supplies `issueToken`, `findLiveTokenEntry` and `spendThen`.
- **`./two-factor-challenge`** supplies `MFA_CHALLENGE_TTL_MS`, so the claim check has the same lifetime as an MFA challenge.
- **`../token-types`** supplies `DELETION_RESTORE_TOKEN_TYPE`.
- **`src/modules/users/index.ts`** supplies `isRestorable` and the `UserDocument` type.
- **`src/infrastructure/http/response.ts`** supplies `generateSuccess` and `generateReject`.
- **`src/infrastructure/http/errors.ts`** supplies `rejectDatabaseEnvelope`.
- **`src/infrastructure/i18n/index.ts`** supplies `t`, used for the 401 message `account.login.restore-challenge-invalid`.
- **Controllers** `post-login.ts`, `post-login-2fa.ts` and `get-oauth-callback.ts` are the login doors that sit in the same dependency graph. `restoreAtSignIn` returns `{ user, amr }` so the caller can mint the session.

## Notes
- Every refusal returns the same 401 with one message. It covers an unknown, expired or spent token, a missing `amr`, and an account whose grace has ended.
- The token is minted only after every factor the account has passed, so the second factor is asked once.
- Only the request whose own write removed the token may restore. If the write fails, the spend rolls back and the token stays live for a retry.
- `buildDeletionPending` falls back to `new Date()` for `purgeAt`. `isRestorable` guarantees `purgeAt` is set, and the optional type comes from the schema.
- `expiresAt` is computed from `Date.now()` after the token is issued, so it may differ slightly from the token's stored expiry.
>>>>>>> core
