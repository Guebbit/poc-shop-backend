---
source: src/modules/account/controllers/post-signup.ts
generated_at: 2026-12-15T06:08:22.362910+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/post-signup.ts

## Purpose
Express controller for `POST /account/signup`. It is a thin HTTP adapter over the account service's `signup`. It accepts JSON only, with no image upload, because an unregistered caller writes nothing to the store. On success it also signs the new user in by setting session cookies.

## Key elements
- **`postSignup(request, response)`** is the exported handler.
  - It passes `request.body ?? {}` unparsed to the service's `signup`. Validation, including unknown fields, repeat-password match and terms accepted, lives in the service. A missing body (express 5 leaves it unset) therefore gets the same 422 as a body of empty fields.
  - It builds a session proof `{ amr: [AMR.password], provedAt: Date.now() }`.
  - On a failed result it increments `authSignupTotal{status:'failure'}` and calls `rejectResponse` with the result's status and errors.
  - On success it increments `authSignupTotal{status:'success'}`, sends the verification email, calls `issueSession`, and returns a 201 `Account`.
  - A final `.catch` increments the failure metric and calls `rejectDatabaseError(response, 'signup', error)`.
- **`SIGNUP_LOCATION`** is the constant `'/account'`. It is the location given with every 201, and it is the same for everyone.

## Relationships
- **`src/modules/account/services/index.ts`**: provides `accountService`, whose `signup` and `sendVerificationEmail` methods this controller calls.
- **`src/modules/account/session/session.ts`**: `issueSession(request, response, data.id, proof)` sets the session cookies.
- **`src/modules/account/domain/session-proof.ts`**: supplies `AMR.password` for the proof.
- **`src/modules/account/metrics.ts`**: `authSignupTotal` counts outcomes labeled success, failure or refused.
- **`src/infrastructure/http/response.ts`**: `rejectResponse` and `createdResponse<Account>` build the replies.
- **`src/infrastructure/http/errors.ts`**: `rejectDatabaseError` handles unexpected errors.
- **`src/infrastructure/http/request.ts`**: `callerContextOf(request)` supplies the caller context passed to the service.
- **`src/infrastructure/http/middlewares/antibot-log.ts`**: `logAntibotRefusal('email-policy', ...)` logs a refused address.
- **`src/infrastructure/adapters/logger.ts`**: logs verification-email queue failures.
- **`src/modules/users/friends/account.ts`**: `accountUserService.toAccount(data, null)` maps the document to the `Account` response, with no role.
- **`src/types/index.ts`**: provides the `Account` and `SignupRequest` types.
- **`src/modules/account/routes.ts`**: this is the route module's neighbor in the graph. The controller itself does not reference it.

## Notes
- **Refused addresses look like real signups.** If `data.isNew` is true (Mongoose `Document#isNew`, which stays true until `.save()`), the email policy ("rung 2") refused the address and nothing was created. The handler still returns the same 201 body and `Location`, logs the refusal and counts `status: 'refused'`. It sends no verification email and sets no session cookies.
- **Cookies are the only difference.** The missing `Set-Cookie` is the only thing that distinguishes a refused response from a real one. The code comments say rung 2 is off by default and that the 409 for an address in use already leaks existence.
- **Verification email is fire-and-forget.** The 201 does not wait for the queue. A failure is only logged through `logger.error`.
- **Session cookies only.** The body stays `Account`. The frontend's `POST /account/refresh` bootstrap mints the access token, as it does after the OAuth callback.
- **The user starts as `unverified`.** The comments say an unproven address can browse freely, so a second login would add friction without security benefit.
- **No role is granted.** Self-service signup grants no role, so `toAccount` is called with `null`.
