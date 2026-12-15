---
source: src/modules/account/controllers/post-login-2fa-send.ts
source_sha256: 279de6151e5d155db7e058e4420b9306b483405c50c75f40eb5e5f91e6881c6b
context_sha256: 8f1a9b615c36916a40888289494a5806dd5b8617eca88a9b25b65f70a57b5979
generated_at: 2026-12-14T11:28:31.106633+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/post-login-2fa-send.ts

## Purpose
Express controller for `POST /account/login/2fa/send`. It is a thin HTTP adapter over `twoFactorService.sendLoginCode`. It sends a fresh two-factor code (the doc comment says by mail or text) for a live login challenge. The endpoint is public, like the rest of the login flow, because the challenge token acts as the credential.

## Key elements
- `postLoginTwoFactorSend(request, response)` is the only export. It does the following:
  1. Validates the body with `parseBody(SendTwoFactorCodeBody, ...)`. If validation fails, it increments the failure metric with `method: 'unknown'` and returns. The 400 response itself is presumably written by `parseBody`; this file doesn't show it.
  2. Takes `method` from the parsed body.
  3. Resolves the challenge from `parsed.challenge`, falling back to `readMfaChallengeCookie(request)`. If neither exists, it responds 401 with `t('account.two-factor.challenge-invalid')`.
  4. Calls `twoFactorService.sendLoginCode(challenge, method, callerContextOf(request))`.
  5. If `refused(response, result)` is true, it counts a failure and returns. Otherwise it counts a success and sends `successResponse<TwoFactorDelivery>(response, result.data, 200)`.
  6. On a thrown or rejected error, it counts a failure and calls `rejectDatabaseError(response, 'postLoginTwoFactorSend', error)`.

## Relationships
- `../services` (`twoFactorService`) supplies `sendLoginCode`, which holds the business logic.
- `../metrics` supplies the `authTwoFactorCodeSentTotal` counter, labelled by `method` and `status` (`success` or `failure`).
- `../oauth/mfa-redirect` supplies `readMfaChallengeCookie`. This is the same cookie fallback that `postLoginTwoFactor` uses.
- `@infrastructure/http/controller` supplies `parseBody` and `refused`.
- `@infrastructure/http/response` supplies `successResponse` and `rejectResponse`.
- `@infrastructure/http/errors` supplies `rejectDatabaseError`.
- `@infrastructure/http/request` supplies `callerContextOf`.
- `@infrastructure/i18n` supplies `t` for the localized 401 message.
- `@types` supplies the `TwoFactorSendRequest` and `TwoFactorDelivery` types.
- `src/modules/account/routes.ts` is a graph neighbor and presumably mounts this handler. The file doesn't show that.

## Notes
- Every exit path increments `authTwoFactorCodeSentTotal` once. Body-validation failures are labelled `method: 'unknown'` because no method has been parsed yet.
- The handler returns early without a value on validation or refusal paths. It returns a promise only on the service path.
