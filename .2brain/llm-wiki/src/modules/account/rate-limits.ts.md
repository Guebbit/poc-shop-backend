---
source: src/modules/account/rate-limits.ts
source_sha256: 974b2850a1e71c65184787d41034de48fe5e389d308b2cfc17bee655650d9e02
context_sha256: c20efab185ee5f7a0ed3ef9196f919db4df4ffe233dcc51f0d7bd52e983675d1
generated_at: 2026-12-14T11:34:28.053637+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/rate-limits.ts

## Purpose
Declares account's rate-limit budgets as data (`RateLimitBudget`) and turns them into Express middleware arrays through the shared `buildRateLimiter` factory. Numeric limits and windows come from `accountRateLimitData` (imported from `./rate-limits.generated`). This file adds keying, skip rules and success semantics on top. The budgets are declared on `./module.ts`'s `rateLimits`.

## Key elements
- `credentialLimiters` (`RequestHandler[]`): budgets for public credential routes (login, token confirms, second-factor login, OAuth). It holds a per-account identity limiter plus the shared device, address and address-block limiters. Only failures spend these budgets (`skipSuccessfulRequests`).
- `signedInCredentialLimiters`: the same shape for routes that run `isAuth` first and re-prove the caller (`POST /account/password`, `/reauth`). Its per-account bucket is keyed by `ACCOUNT_KEYING`, never by a body field.
- `loginChallengeGate`: middleware mounted after `credentialLimiters`. It calls `humanChallengeGate` once the identity budget or the address-block budget is at least half spent (`CHALLENGE_AFTER_BUDGET_SPENT = 0.5`). Otherwise it calls `next()`.
- `passwordCheckLimiters`: per-address and per-block budgets for the unauthenticated `POST /account/password/check`. Every request counts, because that route can trigger an outbound HIBP lookup.
- `signupLimiters`: identity (submitted email), address and block budgets. Every request counts, success included, so Sybil signups spend the budget.
- Reset-request budgets (`resetRequestLimiters`) follow the same pattern. Their identity budget keys on the submitted email, and the declarations are cut off in the portion shown here.
- MFA challenge budgets (`mfaChallengeLimiter`, `mfaSendLimiter`) are named in the module doc comment, but their definitions are not in the portion shown here.
- Internal budgets (not exported): `CREDENTIAL_IDENTITY_BUDGET`, `SIGNED_IN_CREDENTIAL_BUDGET`, `CREDENTIAL_DEVICE_BUDGET`, `CREDENTIAL_ADDRESS_BUDGET`, `CREDENTIAL_BLOCK_BUDGET`, `PASSWORD_CHECK_*`, `SIGNUP_*` and `RESET_*`.
- `SHARED_CREDENTIAL_LIMITERS`: the device, address and block limiters, built once and spread into both credential arrays. An address or block therefore spends one counter whichever route it fails on.
- `namesAnAccount`: true when the body has an `email` or `username`. The identity budget is skipped when it is false.
- `credentialAttemptSucceeded`: counts an attempt as a success only if `request.credentialAttemptFailed` is unset and the status is below 400. A failure that redirects (OAuth, 302) is therefore still counted.

## Relationships
- `@infrastructure/http/middlewares/rate-limit`: supplies `buildRateLimiter`, the keying helpers (`identityOf`, `addressBlockOf`, `readBodyField`, `ACCOUNT_KEYING`, `KEYED_BY_*`) and the counter readers (`rateLimitInfoOf`, `priorHits`).
- `@infrastructure/http/middlewares/human-challenge`: `loginChallengeGate` delegates to `humanChallengeGate`.
- `./session/device-cookie`: `holdsDeviceCookie` makes the identity limiter skip a request. `presentsFailingDeviceCookie` decides whether the device budget counts.
- `./oauth/mfa-redirect` (`readMfaChallengeCookie`), `./mail-budget` (`MAIL_RECIPIENT_BUDGET`) and `@infrastructure/security/pseudonymise` are imported. How they are used falls in the part of the file not shown here. The code shown does state that `mail-budget.ts` has a canonical-mailbox budget that backs up the signup budgets.
- `@types`: provides `RateLimitBudget`.
- The unit and integration tests (`rate-limits`, `identity-rate-limit`, `device-cookie-budget`, `auth-hardening`) cover this file. The docs `docs/understand/defences/authentication.md` and `docs/understand/defences/automation-and-abuse.md` describe the defences.

## Notes
- `credentialLimiters` is exported as an array because Express flattens arrays, so a route cannot apply only part of the set.
- The identity limiter stores its info under a distinct property name, `credentialIdentityRateLimit`. The block limiter does the same with `credentialBlockRateLimit`. Without this, the chained limiters would overwrite each other's `request` info, and `loginChallengeGate` reads both properties.
- The identity budget is skipped when the body names no account, or when the request holds a device cookie. Skipping nameless requests avoids putting a whole /24 into one shared bucket. The address and block budgets still bound those routes.
- Trade-off in `SIGNED_IN_CREDENTIAL_BUDGET`: one bucket per account is shared across sessions. A stolen session that spends it also refuses the owner's other sessions. A fresh login is not counted and is enough for `DELETE /account/sessions`.
- The signup identity budget keys on the submitted string, so a `+tag` gets a fresh bucket there. The address, block and canonical-mailbox budgets still bound this.
- When Redis is down, counters fall back to in-memory (`failoverStore`), and the challenge gate reads those numbers.
- Missing rate-limit info (the limiter did not run) counts as "not yet spent".
