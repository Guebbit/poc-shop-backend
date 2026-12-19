---
source: src/modules/account/services/two-factor-challenge.ts
source_sha256: f813ca18abd196dd06c728432639aa58fa6e50769a99e749fe09c207e6a5fe56
context_sha256: fa013535e5010458624116a768db9b0153fbe49fa0fa704917f720bfb7a22739
generated_at: 2026-12-19T11:16:45.935635+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/two-factor-challenge.ts

## Purpose
Implements the second step of a 2FA login: building the MFA challenge, sending a delivered code against it, and verifying the code. It deliberately stops short of minting a session. `src/modules/account/controllers/post-login-2fa.ts` turns a verified challenge into cookies.

## Key elements
- **`MFA_CHALLENGE_TTL_MS`**: 5 minutes. Used when every armed factor is read off a device. Also exported for the deletion-restore claim check.
- **`MFA_CHALLENGE_DELIVERED_TTL_MS`**: 10 minutes. Used when any armed factor delivers a code, so the window covers mail delivery. Also exported for the rate-limits module, which windows the MFA challenge budgets to the same lifetime.
- **`buildLoginChallenge(user, amr)`**: Marked `@internal`. It picks the TTL from the armed methods and issues a token of type `MFA_CHALLENGE_TOKEN_TYPE` that carries `amr`. It returns an `MfaChallenge` with `mfaRequired`, `challenge`, `expiresAt`, `methods` and an optional `defaultMethod` (the first armed method). It does no password check, so it is kept off `twoFactorService`.
- **`sendLoginCode(challenge, method, context)`**: Backs `POST /account/login/2fa/send`. It looks up the live challenge token and delivers a code through `deliverArmedCode`. An invalid challenge gets a 401, and DB errors go through `rejectDatabaseEnvelope('auth', …)`. The outcome is wrapped in `audited(...)` with `AUTH_2FA_CODE_SENT`. The cooldown is enforced here, not only in the route limiter.
- **`VerifiedChallenge`**: `{ user, amr, byBackupCode }`, the result handed to `postLoginTwoFactor`.
- **`verifyLoginChallenge(challenge, code, context)`**: Backs `POST /account/login/2fa`. It finds the live challenge entry and refuses (401) when the challenge is missing, the user has no `twoFactorEnabledAt`, or the entry has no `amr`. Otherwise it calls `verifyArmedFactor` and `settleVerdict`, and on success it redeems the challenge. It records `AUTH_2FA_CHALLENGE_FAILED` on any failure.
- **`redeemChallenge` (private)**: Spends the challenge with `spendThen`, then persists the user's two-factor methods via `accountUserService.persistTwoFactorMethods`. If a backup code was used, it calls `notifyBackupCodeUsed(saved, context, 'sign-in')`. It returns a 401 if this request did not do the spend.

## Relationships
- **`./tokens`**: `issueToken`, `findLiveToken`, `findLiveTokenEntry` and `spendThen` provide the single-use, hashed-at-rest challenge. This is the same `verificationtokens` mechanism that password reset and account deletion use. `../token-types` supplies `MFA_CHALLENGE_TOKEN_TYPE`.
- **`./two-factor-outcomes`**: `armedEntries`, `summarize`, `deliverArmedCode`, `audited` and `notifyBackupCodeUsed`.
- **`./two-factor-lockout`**: `verifyArmedFactor` and `settleVerdict` check the code and apply the verdict.
- **`../audit` and `@infrastructure/observability/audit`**: `accountAuditActions` and `recordAudit`.
- **`@infrastructure/http/response` and `@infrastructure/http/errors`**: `generateSuccess`, `generateReject`, and `rejectDatabaseEnvelope`.
- **`@infrastructure/i18n`**: `t(...)` for the "challenge-invalid" message.
- **`@domain-primitives/time`**: `MINUTE_MS`.
- **Controllers**: `post-login.ts` and `get-oauth-callback.ts` likely call `buildLoginChallenge` to start the challenge, but the file doesn't show this. `postLoginTwoFactor` consumes `verifyLoginChallenge`.
- **`./deletion-sign-in`**: The TTL doc says `MFA_CHALLENGE_TTL_MS` is exported for the deletion-restore claim check.

## Notes
- Every failed lookup returns the same 401 invalid-challenge message. A missing or expired challenge and an account without 2FA are indistinguishable to the caller.
- A wrong code leaves the challenge live, and `mfaChallengeLimiter` bounds the retries. A right code spends it. Only the request whose own write removed it may mint, so a concurrent twin is refused.
- `verifyLoginChallenge` audits failures only. `postLoginTwoFactor` fires `AUTH_LOGIN` once a session exists.
- A challenge with no stored `amr` is refused rather than defaulted to a password proof.
