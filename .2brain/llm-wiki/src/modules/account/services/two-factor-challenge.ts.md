---
source: src/modules/account/services/two-factor-challenge.ts
source_sha256: f813ca18abd196dd06c728432639aa58fa6e50769a99e749fe09c207e6a5fe56
context_sha256: fa013535e5010458624116a768db9b0153fbe49fa0fa704917f720bfb7a22739
generated_at: 2026-12-14T11:41:21.667418+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/two-factor-challenge.ts

## Purpose
Implements the second step of a 2FA login: building the MFA challenge, delivering a code against it, and verifying the code. It stops short of minting a session. `src/modules/account/controllers/post-login-2fa.ts` turns a verified challenge into cookies.

## Key elements
- **`MFA_CHALLENGE_TTL_MS`**: 5 minutes. It applies when every armed factor is read off a device. It is also exported for the deletion-restore claim check.
- **`MFA_CHALLENGE_DELIVERED_TTL_MS`**: 10 minutes. It applies when any armed factor is delivered, for example by email. It is exported for the rate-limits module, which windows the MFA challenge budgets to the same lifetime.
- **`buildLoginChallenge(user, amr)`**:
  - Marked `@internal` and kept off `twoFactorService`, because it mints a challenge with no password check.
  - Picks the TTL from the armed methods.
  - Issues a token with `issueToken`, storing `amr`.
  - Returns an `MfaChallenge` with `mfaRequired`, `challenge`, `expiresAt`, per-method `methods` summaries, and `defaultMethod`, which is the first armed handler.
- **`sendLoginCode(challenge, method, context)`**:
  - Handles `POST /account/login/2fa/send`.
  - Resolves the user from a live challenge. An invalid challenge gets a 401.
  - Delivers through `deliverArmedCode`.
  - Is wrapped in `audited(...)` with `AUTH_2FA_CODE_SENT`.
  - Database errors become `rejectDatabaseEnvelope('auth', ...)`.
- **`VerifiedChallenge`**: the success payload, `{ user, amr, byBackupCode }`.
- **`redeemChallenge`** (private):
  - Spends the challenge with `spendThen`.
  - Persists the user's 2FA methods with `accountUserService.persistTwoFactorMethods`.
  - Calls `notifyBackupCodeUsed` if a backup code was used.
  - Returns a 401 if another request already spent the challenge.
- **`verifyLoginChallenge(challenge, code, context)`**:
  - Handles `POST /account/login/2fa`.
  - Finds the live challenge entry and rejects with 401 if it is missing.
  - Rejects with 401 if 2FA is not enabled or the entry has no `amr`.
  - Checks the code with `verifyArmedFactor`, then passes the verdict to `settleVerdict`, which calls `redeemChallenge` on success.
  - Records `AUTH_2FA_CHALLENGE_FAILED` on any failure.

## Relationships
- **`./tokens`**: supplies `issueToken`, `findLiveToken`, `findLiveTokenEntry` and `spendThen`. Challenges are single-use, hashed-at-rest verification tokens, the same mechanism as password reset and account deletion confirmation.
- **`./two-factor-outcomes`**: supplies `armedEntries`, `summarize`, `deliverArmedCode`, `audited` and `notifyBackupCodeUsed`.
- **`./two-factor-lockout`**: supplies `verifyArmedFactor` and `settleVerdict`, which check the code and settle the verdict.
- **`../audit`**: provides `accountAuditActions`, used with `recordAudit` from `@infrastructure/observability/audit`.
- **`@infrastructure/http/response` and `@infrastructure/http/errors`**: provide `generateSuccess`, `generateReject` and `rejectDatabaseEnvelope`.
- **`@infrastructure/i18n`**: `t(...)` supplies the localized error text.
- **`@domain-primitives/time`**: `MINUTE_MS` is used to compute the TTLs.
- **`../token-types`**: `MFA_CHALLENGE_TOKEN_TYPE`.
- **`@modules/users`**: `accountUserService` and `UserDocument`.
- **Controllers**: `post-login.ts` and `get-oauth-callback.ts` are listed as graph neighbors. By the file's design, the login doors are the only intended callers of `buildLoginChallenge`.

## Notes
- Failure responses are deliberately uniform. A missing, wrong-type or expired challenge and an account without 2FA all return 401, so callers cannot tell which case they hit.
- A challenge with no stored `amr` is refused. It is never defaulted to a password proof.
- A wrong code leaves the challenge live, and `mfaChallengeLimiter` bounds retries. A correct code spends the challenge first. Only the request whose own write removed it can mint, so a concurrent duplicate gets a 401.
- Only failures are audited here. `AUTH_LOGIN` is fired by `postLoginTwoFactor` once a session actually exists.
- The send cooldown is enforced in this service, not only in the route limiter, because the endpoint sends mail for unauthenticated callers.
