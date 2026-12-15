---
source: src/modules/account/services/signup.ts
source_sha256: 3dad5bffe088b8dbad1e69fcec1fd6ce0630d2ce5a5eba910fc1152a6c79fd7a
context_sha256: 0c5263bb477ca982ff083093ce838e7952789a9a45eff001a458ad43a3dd5875
generated_at: 2026-12-14T11:41:02.481025+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/services/signup.ts

## Purpose
Implements `POST /account/signup`. It parses and validates the request body, runs a series of gates (breached-password check, anti-automation email policy), then creates the account in one flow. It also records an audit entry and an analytics event for the outcome. Logging in lives in `./login`.

## Key elements
- `signup(body, callerContext)` is the exported entry point. It returns `Promise<ResponseSuccess<UserDocument> | ResponseReject>`.
  - It parses `body` against `signupSchema`. A parse failure becomes a 422 built with `validationErrors`.
  - On success it chains the gates in order: `guardBreachedPassword`, then `guardEmailPolicy`, then `createAccountIfEmailFree`. The first gate that answers decides the result.
  - Afterwards it records the audit entry and, if an account was really created, emits the analytics event.
- `signupSchema` is the contract's `SignupBody` (strict, so an unknown key gives a 422) extended with three fields:
  - `analyticsConsent` uses `optionalBooleanSchema`. If it is absent, nothing is stored.
  - `termsAccepted` is decoded with `parseFormBoolean` and must be literal `true`.
  - A `superRefine` checks that `passwordConfirm` matches `password`.
- `SignupInput` is the exported type inferred from `signupSchema`.
- `guardBreachedPassword` calls `assertPasswordNotBreached`. If it finds breach errors, it returns a 422 reject. Otherwise it returns `undefined`.
- `guardEmailPolicy` calls `checkEmailPolicy`. On a `'refused'` verdict, it returns a decoy success built with `accountUserService.buildSignupDecoy`. Nothing is persisted.
- `createAccountIfEmailFree` calls `emailTaken`.
  - If the email is taken, it returns a 409 reject with `ERROR_CODES.EMAIL_ALREADY_USED`.
  - Otherwise it calls `registerSelfService`, storing the current locale (`getCurrentLocale()`), the analytics answer and the terms acceptance. It then calls `enqueueIfPending` on the created user.
  - Any rejection is mapped through `rejectDatabaseEnvelope('auth', error)`.

## Relationships
- **`./breached-passwords`** supplies `assertPasswordNotBreached`, the first gate.
- **`@infrastructure/adapters/antibot`** supplies `checkEmailPolicy`, the second gate.
- **`@modules/users/friends/account`** supplies `accountUserService` (`emailTaken`, `registerSelfService`, `enqueueIfPending`, `buildSignupDecoy`). It is the only path to user persistence.
- **`@infrastructure/http/response`** supplies `generateSuccess`, `generateReject`, `validationErrors` and the response types.
- **`@infrastructure/http/errors`** supplies `rejectDatabaseEnvelope`.
- **`@infrastructure/http/request`** supplies `parseFormBoolean`.
- **`@infrastructure/http/schemas`** supplies `optionalBooleanSchema`.
- **`@infrastructure/i18n`** supplies `t` for the error messages and `getCurrentLocale` for the locale stored on the user.
- **`../consent-record`** supplies `analyticsAnswer` and `termsAcceptance`. The decoy and the real registration both spread these into their payloads.
- **`../audit`** supplies the account audit actions, including the signed-up action. It is recorded through `recordAudit` from `@infrastructure/observability/audit`.
- **`../analytics`** supplies the account analytics events, including the user-signed-up event. It is emitted through `emitAnalyticsEvent` and `buildAnalyticsBase` from `@infrastructure/observability/analytics`.

## Notes
- **Decoy detection:** a document that `Document#isNew` reports as new was never saved. That only happens on the antibot decoy path, so `isNew === true` means no account was created. The audit then records `failure` with actor `anonymous`. A decoy therefore looks identical to a real signup in the response but not in the audit trail.
- **Gate order:** a breached password is rejected first, so no other check runs after it. The email-taken lookup comes last.
- **Single catch:** the `.catch` in `createAccountIfEmailFree` covers both the taken-email lookup and the registration, because both can throw database errors.
- **Analytics consent:** for the event, the stored `result.data.analyticsConsent` wins. `callerContext.analyticsConsent` (the banner header) is used only if the form carried no answer. The code points to `docs/understand/analytics.md#consent` for this.
- **Success audit:** it records actor `user` with the new user's id.
- **No image:** signup accepts no image, so a new account has none.
