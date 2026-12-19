---
source: src/modules/account/controllers/post-signup.ts
source_sha256: 901bd91ca06fc0a1c9d398298260f9a6d1c2cf8aa634a0f011b66c857c659440
context_sha256: 7a1c1761d29a7440346a44d69230cf37eb0a7d6100eb8817a55ca6e53b9f5982
generated_at: 2026-12-19T11:12:53.882378+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/post-signup.ts

## Purpose
Express controller for `POST /account/signup`. It is a thin HTTP adapter over `accountService.signup`. It accepts JSON only, with no image upload, because an unregistered caller writes nothing to the store. On success it queues a verification email, starts a session through cookies, and answers 201 with the new `Account`.

## Key elements
- `postSignup(request, response)`: the exported handler.
  - It passes `request.body ?? {}` to the service unparsed. The service validates it, so an absent body gets the same 422 as a body of empty fields.
  - It builds a session `proof` of `{ amr: [AMR.password], provedAt: Date.now() }`.
  - It calls `accountService.signup(body, callerContextOf(request))` and branches on the result.
- `SIGNUP_LOCATION` (`'/account'`): the location value sent with every 201. It is the same for real and refused signups and is never an id.

Outcomes:
- **Service failure**: it increments `authSignupTotal{status:'failure'}` and calls `rejectResponse(response, result.status, result.errors)`.
- **Refused address** (`data.isNew` is still true, so the document was never saved):
  - It calls `logAntibotRefusal('email-policy', ...)`.
  - It increments `authSignupTotal{status:'refused'}`.
  - It sends a 201 that looks like a real signup, with no verification email and no session.
- **Success**:
  - It increments `authSignupTotal{status:'success'}`.
  - It queues the verification email fire-and-forget. A failure to queue is only logged with `logger.error`.
  - It calls `issueSession(request, response, data.id, proof)`.
  - It then sends `createdResponse<Account>` with `accountUserService.toAccount(data, null)`.
- **Thrown or rejected error**: it increments the failure metric and calls `rejectDatabaseError(response, 'signup', error)`.

## Relationships
- `src/modules/account/services/index.ts`: supplies `accountService`, whose `signup` and `sendVerificationEmail` methods this handler calls.
- `src/infrastructure/http/response.ts`: supplies `rejectResponse` and `createdResponse`.
- `src/infrastructure/http/errors.ts`: supplies `rejectDatabaseError`, the catch-all error mapper.
- `src/infrastructure/http/request.ts`: supplies `callerContextOf`.
- `src/infrastructure/http/middlewares/antibot-log.ts`: supplies `logAntibotRefusal`, used for refused addresses.
- `src/modules/account/session/session.ts`: supplies `issueSession`, which sets the session cookies.
- `src/modules/account/domain/session-proof.ts`: supplies `AMR`, the authentication method reference used in the proof.
- `src/modules/account/metrics.ts`: supplies the `authSignupTotal` counter.
- `src/infrastructure/adapters/logger.ts`: logs email-queue failures.
- `src/modules/users/friends/account.ts`: supplies `accountUserService`, whose `toAccount` maps the document to the `Account` response. The role is `null` because self-service signup grants none.
- `src/types/index.ts`: supplies the `Account` and `SignupRequest` types.
- `src/modules/account/routes.ts`: presumably mounts this handler on the signup route. That wiring is not visible in this file.

## Notes
- **Indistinguishable refusal:** the refused-address 201 has the same body and `Location` as a real signup. The only visible differences are the absence of `Set-Cookie` and of the verification email. A code comment says the 409 for an address already in use already leaks existence.
- **Cookies only:** the response body stays `Account`. The frontend's `POST /account/refresh` bootstrap mints the access token, as it does after the OAuth callback.
- **Unverified sessions:** the new session is issued as an `unverified` audience, so the user does not need a second login before verifying.
- **Express 5 body handling:** `request.body` can be unset when no parser matches the content-type, and multer does not prevent this on non-multipart bodies. This is why the type includes `| undefined` and the code uses `?? {}`.
