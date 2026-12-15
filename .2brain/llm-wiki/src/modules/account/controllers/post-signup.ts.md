---
source: src/modules/account/controllers/post-signup.ts
generated_at: 2026-12-14T11:29:25.172964+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/controllers/post-signup.ts

## Purpose
Express controller for `POST /account/signup`. It is a thin HTTP adapter over `accountService.signup`. It accepts JSON only, because no image or other upload is written before registration. It maps the service result to a 201 `Account` response, a rejection, or a database-error response. On a real signup it also starts email verification and signs the new user in.

## Key elements
- `postSignup(request, response)`: the exported handler.
  - Passes `request.body ?? {}` unparsed to `accountService.signup`. The service does the validation, so every caller gets the same 422. A missing body gives the same 422 as a body of empty fields.
  - Builds a session proof `{ amr: [AMR.password], provedAt: Date.now() }`.
  - On `!result.success`: increments `authSignupTotal{status:'failure'}` and calls `rejectResponse` with the service's status and errors.
  - On `data.isNew` (the email-policy "rung 2" refusal, where no account was created): calls `logAntibotRefusal('email-policy', …, 201)`, increments `status:'refused'`, and returns the same 201 as a real signup.
  - On a real signup:
    - Increments `status:'success'`.
    - Calls `accountService.sendVerificationEmail` fire-and-forget. A failure is logged with `logger.error` and does not affect the response.
    - Calls `issueSession(request, response, data.id, proof)`, then sends `createdResponse<Account>`.
  - A final `.catch` increments `failure` and calls `rejectDatabaseError(response, 'signup', error)`.
- `SIGNUP_LOCATION` (`'/account'`): the Location value for every 201. It is the same for refused and real signups, so the header reveals nothing.

## Relationships
- `src/modules/account/services/index.ts`: supplies `accountService`, whose `signup` and `sendVerificationEmail` are called here.
- `src/modules/account/session/session.ts`: `issueSession` sets the session cookies.
- `src/modules/account/domain/session-proof.ts`: `AMR.password` supplies the proof method.
- `src/modules/users/friends/account.ts`: `accountUserService.toAccount(data, null)` builds the response body. The role is `null` because self-service signup grants none.
- `src/infrastructure/http/response.ts`: provides `createdResponse` and `rejectResponse`.
- `src/infrastructure/http/errors.ts`: provides `rejectDatabaseError`.
- `src/infrastructure/http/request.ts`: provides `callerContextOf`.
- `src/infrastructure/http/middlewares/antibot-log.ts`: `logAntibotRefusal` records refused signups.
- `src/modules/account/metrics.ts`: provides the `authSignupTotal` counter.
- `src/infrastructure/adapters/logger.ts`: logs verification-email queue failures.
- `src/types/index.ts`: provides the `Account` and `SignupRequest` types.
- `src/modules/account/routes.ts`: wires this handler to the route.

## Notes
- The refused and real 201 bodies are identical. The only difference is that the refused response has no Set-Cookie, because no session is issued. The code comments accept this as near-indistinguishable, since rung 2 is off by default and the 409 for an address already in use already reveals that the address exists.
- The session is cookie-only. The frontend calls `POST /account/refresh` to get its access token, as it does after the OAuth callback.
- The new user is signed in as `unverified`. The email-verification step does not block access.
- `request.body` is typed `| undefined` because Express 5 leaves it unset when no parser matches. Multer does not guard against this.
