---
source: src/modules/account/rate-limits.ts
source_sha256: 974b2850a1e71c65184787d41034de48fe5e389d308b2cfc17bee655650d9e02
context_sha256: bfaa53e32cca7835d647539c776a4c0fd64ff67991c052aad9b0e5ce02945f36
generated_at: 2026-12-19T11:14:45.177655+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/rate-limits.ts

## Purpose
Declares the account module's rate-limit budgets as data (`RateLimitBudget`) and turns them into Express middleware with `buildRateLimiter`, the same factory other modules use. It covers credential-guessing, Sybil-shaped signup and reset-request abuse, the password-strength check, and MFA challenges. The numeric limits come from `./rate-limits.generated` (`accountRateLimitData`). This file adds the keying, skip rules and success semantics.

## Key elements
- **`credentialLimiters`**: `RequestHandler[]` for public credential routes (login, token confirms, second-factor login, OAuth). It chains four limiters:
  - a per-account identity budget, which counts only when the body names an `email` or `username` and no device cookie is held. It uses `identityOf`, escalates with `doublings: 3`, and exposes its counter as `credentialIdentityRateLimit`.
  - a device-cookie budget, keyed by address, counted only when a failing familiar-device cookie is presented.
  - a per-address budget.
  - a per-address-block budget, which exposes its counter as `credentialBlockRateLimit`.
- **`signedInCredentialLimiters`**: the same shared address, block and device limiters, but with a per-account budget keyed by `ACCOUNT_KEYING` (the signed-in account, never a body field). It is for routes that run `isAuth` first and re-prove the caller (`/account/password`, `/reauth`).
- **`SHARED_CREDENTIAL_LIMITERS`** (internal): the device, address and block limiters, built once so each address or block spends a single counter across all credential routes.
- **`loginChallengeGate`**: middleware that calls `humanChallengeGate` once the identity or block failure budget is at least 50% spent (`CHALLENGE_AFTER_BUDGET_SPENT = 0.5`). Otherwise it calls `next()`. It uses `rateLimitInfoOf` and `priorHits` to read the counters.
- **`passwordCheckLimiters`**: per-address and per-block budgets for `POST /account/password/check`. Every request counts, because the route can trigger outbound HIBP lookups.
- **`signupLimiters`**: identity (submitted email), address and block budgets. None skip successful requests, because the 201s are the abuse.
- **Reset-request budgets**: identity and address budgets, and probably more, are defined after the visible part of the file. `resetRequestLimiters`, `mfaChallengeLimiter` and `mfaSendLimiter` are named in the module header.
- **`credentialAttemptSucceeded`** (internal): treats a request as successful only if `response.statusCode < 400` and `request.credentialAttemptFailed` is not set. This lets failures that redirect (OAuth, a 302) still count.

## Relationships
- **`@infrastructure/http/middlewares/rate-limit`** (`src/infrastructure/http/middlewares/rate-limit.ts`): supplies `buildRateLimiter`, the key generators (`identityOf`, `addressBlockOf`), `readBodyField`, `rateLimitInfoOf`, `priorHits`, and the `KEYED_BY_*` labels and `ACCOUNT_KEYING`.
- **`src/infrastructure/http/middlewares/human-challenge.ts`**: `humanChallengeGate` is the challenge that `loginChallengeGate` delegates to.
- **`src/modules/account/session/device-cookie.ts`**: `holdsDeviceCookie` and `presentsFailingDeviceCookie` decide when the identity and device budgets are skipped.
- **`src/modules/account/oauth/mfa-redirect.ts`**: `readMfaChallengeCookie` is imported, presumably for the MFA challenge keying, which is not visible in the shown portion.
- **`src/modules/account/mail-budget.ts`**: `MAIL_RECIPIENT_BUDGET` is imported. The signup comments point to its canonical-mailbox budget as a backstop for `+tag` variants.
- **`src/infrastructure/security/pseudonymise.ts`**: `pseudonymise` is imported for the keys, and the keyed-by label says the submitted account is pseudonymised.
- **`src/modules/account/module.ts`**: declares these budgets in its `rateLimits`.
- **`src/modules/account/routes.ts`**: presumably mounts the limiters on the routes.
- **`src/types/index.ts`** and **`src/types/rate-limit-budget.ts`**: the `RateLimitBudget` type is imported from `@types` and defined there.
- **Tests**: unit tests in `src/modules/account/tests/unit/rate-limits.test.ts`. Integration tests are `auth-hardening.test.ts`, `device-cookie-budget.test.ts` and `identity-rate-limit.test.ts` in `src/modules/account/tests/integration/`.

## Notes
- The limiters are exported as arrays so that routes apply the whole set. Express flattens arrays, so a route cannot apply part of it.
- Credential budgets use `skipSuccessfulRequests`, so only failures spend them. A shared address such as an office or CI is not locked out by successful logins.
- The per-account budget skips requests that name no account. Keying a token-only confirm would put every neighbour in a /24 into one shared bucket.
- Each of the identity and block limiters uses its own `requestPropertyName`. Otherwise the chained limiters would overwrite one another's info on `request`.
- Trade-off for signed-in budgets: a stolen session that spends the per-account bucket also refuses the owner's other sessions. A fresh login, which is not counted, is enough for `DELETE /account/sessions`.
- The signup identity budget keys on the submitted string, so a `+tag` gets a fresh bucket. The address, block and canonical-mailbox budgets still bound it.
- During a Redis outage the budgets count in memory through `failoverStore`, so `loginChallengeGate` still reads real numbers.
- See `docs/understand/security.md#the-rate-limit-budgets`.
