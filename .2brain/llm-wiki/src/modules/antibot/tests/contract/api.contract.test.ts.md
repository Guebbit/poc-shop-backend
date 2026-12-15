---
source: src/modules/antibot/tests/contract/api.contract.test.ts
source_sha256: 36e600f95e06d36da4132a36b3a1f80d0c0d3b9897c25743a0b1954802ca722a
context_sha256: 806482ef177418cb7f07f362a8fae9e165511388c97e3d1465b45d518afa9f1e
generated_at: 2026-12-14T12:06:53.778194+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/antibot/tests/contract/api.contract.test.ts

## Purpose
Contract tests for the `/antibot` HTTP API (`GET /antibot/challenge`). It also holds an end-to-end check that selecting an anti-bot provider gates a guarded route (`POST /account/signup`). The gate check lives here because `antibot` knows both sides of the handshake: what the client is told to render and what counts as a token. It does this without importing the routes it guards. `GET /config` has its own contract test in `tests/contract/config.contract.test.ts`.

## Key elements
- `setupTestDb()` is called at module level to prepare the test database.
- `describe('GET /antibot/challenge')` has three cases:
  - With `NODE_ANTIBOT_PROVIDER=altcha` and `NODE_ANTIBOT_ALTCHA_SECRET` set, it returns `200`.
  - With the provider unset (the default), it returns `404`.
  - With the vendor-hosted provider `turnstile`, it returns `404`, because the vendor issues its own challenges.
- `describe('the gate it guards, end to end on one guarded route')` posts `SIGNUP_PAYLOAD` to `/account/signup`. The payload is a valid signup body built with `PLAIN_PASSWORD`. It has two cases:
  - With the provider unset (`none`), signup returns `201`.
  - With `turnstile` selected and no token sent, signup returns `403`.

## Relationships
- `@tests/contract` is imported for its side effects only. It presumably sets up the contract-test harness.
- `@tests/setup-test-db` provides `setupTestDb`.
- `@tests/http` provides `api()`, the HTTP client used for every request.
- `@tests/environment` provides `setEnvironment`, which switches `NODE_ANTIBOT_PROVIDER` and the Altcha secret per test.
- `@modules/users/tests/factories` provides `PLAIN_PASSWORD` for the signup payload.
- The signup test exercises the `humanChallengeGate` guard on the `account` module's `POST /account/signup`.

## Notes
- Each test sets the provider itself through `setEnvironment`. A comment says the environment is saved so the Altcha secret does not leak into other suites. The restoring is not visible in this file, so it presumably happens in the shared `setEnvironment` helper.
- The Altcha test asserts only the status code, not the challenge body.
- `tests/support/api.ts` is a listed graph neighbor but is not imported directly here.
