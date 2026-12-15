---
source: scenarios/flows/client.ts
source_sha256: 0abe9a6fb8bf5f42af1c96fc05c2d3f72cf90a0b8a676516a04ff90ec0b202e5
context_sha256: 9463779bb4cf1e3845df7d557fa5aa000e803402d77dc944a18e52c8203957d7
generated_at: 2026-12-14T10:04:10.885032+00:00
model: claude-code:claude-sonnet-5-5
---

# scenarios/flows/client.ts

## Purpose
The HTTP caller that the scenario flow runner uses to drive the app. It holds one base URL and one bearer token, and it reads each response's status and body so that individual flows don't have to. It uses the runtime's `fetch` rather than supertest because it runs during a container boot (`db:bootstrap` → `scenario:apply`), where devDependencies may not be installed.

## Key elements
- `signIn(baseUrl, email, password, totpSecret?)` is the main export. It logs in through the real `POST /account/login` with `transport: 'bearer'`, answers a 2FA challenge if one comes back, and returns a `Caller`. It throws `ScenarioFlowError` unless login returns 200 with a token. The token is read from `token` (jwt mode) or `sessionToken` (cookie mode).
- `Caller` is the interface the flows use:
  - `email` names the actor in error messages.
  - `call<T>(method, path, body?)` throws on any non-2xx and returns the body cast to `T`.
  - `attempt(method, path, body?)` returns the outcome whatever it was, for refusals the flow expects.
- `Attempt` is the raw outcome: `status`, `data`, `errorCode` (the first `errors[].code`) and `errorMessages` (every `errors[].message`). `data` is `undefined` for a 204, for a refusal, and for a non-JSON body.
- `ScenarioFlowError` is the runner's only error type, and it is not exported. Its message includes the actor, method, path, status, error code and the messages or body.
- `send` is the single place `fetch` is called.
- `readAttempt` parses a response into an `Attempt`.
- `answerChallenge` computes a TOTP code with `otplib`'s `generate` and posts it, with the challenge, to `POST /account/login/2fa`. This only happens when a secret is supplied and the login answer has `mfaRequired === true`.

## Relationships
The listed neighbors are not imported here, and this file imports only `node:crypto` and `otplib`. The shown content doesn't reveal how the neighbors use it, but this is the client the flow runner drives the app with, so flow modules such as `actions.ts` and `shop-history.ts` are the plausible consumers of `Caller`.

## Notes
- Every non-GET request gets a fresh `idempotency-key` (`randomUUID()`). Do-not-retry routes such as refund, ship and stock refuse a request without one, and routes that don't use the key ignore it.
- A `FormData` body is sent as-is, and the `content-type` header is dropped so `fetch` can set the multipart boundary. Any other body is JSON-stringified.
- Signing in through the real endpoint makes the caller fresh, which `requireFreshAuth('critical')` demands on checkout and payment routes.
- `call<T>` only verifies the 2xx check. `T` is the flow's own unverified claim about the response body.
- `Method` includes `PATCH`, which is the products module's update shape.
- `ScenarioFlowError` doesn't set a `name` or retain the `Attempt`. Only the message carries the details.
