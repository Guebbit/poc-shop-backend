---
source: src/modules/account/services/deletion-sign-in.ts
source_sha256: 74f076968f42841a89d5afd04313b48721d6c78c8735dee8fae98af4b1c671d2
context_sha256: 9bce87d8071b4bfd01e90d3b1876bda4369a057d99a2df594a87739d568f002e
generated_at: 2026-12-19T11:15:21.210744+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/deletion-sign-in.ts

## Purpose
Handles the sign-in side of the account-deletion grace period. When a user who has scheduled their account's erasure logs in, no session is created. They get a short-lived "claim check" token. Redeeming it at `POST /account/login/restore` cancels the deletion and returns what the caller needs to start the session.

## Key elements
- **`buildDeletionPending(user, amr)`**: Issues a `DELETION_RESTORE_TOKEN_TYPE` token through `issueToken`. The token lives for `MFA_CHALLENGE_TTL_MS` and stores the `amr` (how the sign-in was proven). It returns a `DeletionPending` body with `deletionPending: true`, `challenge`, `expiresAt` and `purgeAt`. It is marked `@internal` and is meant to be called only by the login flows, not exposed on `accountService`. It is minted only after all of the account's factors have passed, so the second factor is asked for once.
- **`RestoredSignIn`**: Interface with `{ user, amr }`. It is what a successful redemption hands back.
- **`redeem` (private)**: Refuses with a 401 if the token entry is missing, has no `amr`, or the user is no longer `isRestorable`. Otherwise it calls `spendThen` with `restoreWrites(user, new Date())`, which spends the token and restores the account in one transaction. If the spend wins, it runs `finishRestore(user, 'sign-in', context)` and returns `generateSuccess({ user, amr })`. If the spend loses, it returns the refusal.
- **`restoreAtSignIn(challenge, context)`**: Exported entry point for `POST /account/login/restore`. It looks up the live token with `findLiveTokenEntry`, then calls `redeem`. Database errors are mapped through `rejectDatabaseEnvelope('auth', error)`.

## Relationships
- **`tokens.ts`**: Provides `issueToken`, `findLiveTokenEntry` and `spendThen`. These handle token minting, lookup and spending.
- **`token-types.ts`**: Provides `DELETION_RESTORE_TOKEN_TYPE`.
- **`two-factor-challenge.ts`**: Provides `MFA_CHALLENGE_TTL_MS`, which this file reuses as the claim check's TTL.
- **`account-deletion.ts`**: Provides `restoreWrites` and `finishRestore`, which carry out the actual cancellation of the deletion.
- **`@modules/users`** (`index.ts`, `authenticatable.ts`): Provides `isRestorable` and the `UserDocument` type.
- **`@infrastructure/http/response`** and **`errors.ts`**: Provide `generateSuccess`, `generateReject` and `rejectDatabaseEnvelope`.
- **`@infrastructure/i18n`** (`index.ts`, `context.ts`): `t()` supplies the localized 401 message for an invalid restore claim check.
- **Controllers** (`post-login.ts`, `post-login-2fa.ts`, `get-oauth-callback.ts`): These are the login doors that call this module. The file's own docs say only the login doors may mint the claim check.
- **`src/modules/account/services/index.ts`**: Neighbor in the dependency graph. The file's docs say `buildDeletionPending` stays off `accountService`.

## Notes
- Every refusal returns the same 401: unknown, expired, spent, or an account whose grace period ran out. The response does not reveal which case it was.
- Only the request whose own write removed the token may restore. A concurrent second redeem gets the refusal.
- A failing write rolls the spend back, so the claim check stays valid for a retry.
- `buildDeletionPending` falls back to `new Date()` for a missing `purgeAt`. `isRestorable` already guarantees it is set, so this only satisfies the schema's optional type.
- `expiresAt` is computed from `Date.now()` after the token is issued, so it may differ slightly from the token's stored expiry.
