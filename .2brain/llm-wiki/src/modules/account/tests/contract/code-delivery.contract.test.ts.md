---
source: src/modules/account/tests/contract/code-delivery.contract.test.ts
source_sha256: 595668b021d0e18ea7a5c3840e960f945840ed4f35a9cdd20e92cbaea620026c
context_sha256: ad3b1af2e0cd90ab2e4cf25b8c8c4517118fedb54976a2a64336b2312e5819e1
generated_at: 2026-12-14T11:44:12.824021+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/contract/code-delivery.contract.test.ts

## Purpose
Contract tests for the mailed-code endpoints (2FA email factor and step-up/reauth email send). They cover two deployment facts that other suites hide. One is mail that reaches no person, because other suites force the `outbox` transport. The other is the single hourly send budget that 2FA sends and step-up sends share.

## Key elements
- `mockOutbox`: an in-memory array of `{ template, data }`, cleared in a top-level `beforeEach`. It records every mail queued, so tests can read the code the recipient would see.
- `jest.mock('@infrastructure/adapters/mailer')`: keeps the real module but replaces `enqueueEmail` with a mock that pushes into `mockOutbox` and resolves.
- `setupTestDb()`: sets up the test database.
- **`a deployment whose mail reaches no person`** (`NODE_MAIL_TRANSPORT=log`):
  - Setting up the `email` 2FA method returns the same 404 status and the same body as an unknown method (`nonsense`). The comparison goes through `withoutInstance`.
  - An OAuth-only account (no password, session `amr: ['google']`) gets `{ methods: [] }` from `GET /account/reauth`. `POST /account/reauth/methods/email/send` returns 422.
- **`the send budget shared by 2FA and step-up`** (`NODE_MAIL_TRANSPORT=outbox`, `NODE_MFA_ACCOUNT_SEND_MAX=2` via `withEnvironmentOverrides`):
  - The test sets up and confirms email 2FA, reading the code from the `account.two-factor-code` mail in `mockOutbox`.
  - It mints a new session with `amr: ['google', 'otp']`.
  - It then sends once to `/account/2fa/methods/email/send` and twice to `/account/reauth/methods/email/send`. The statuses are `[200, 200, 429]`.

## Relationships
- `@tests/contract`: imported for its side effects only.
- `@tests/setup-test-db` (`tests/support/setup-test-db.ts`): provides `setupTestDb`.
- `@tests/environment` (`tests/support/environment.ts`): provides `setEnvironment` and `withEnvironmentOverrides` for switching the mail transport and the send-limit variable.
- `@tests/http` (`tests/support/http.ts`, with `api` from `tests/support/api.ts`): provides `api()` for HTTP requests and `loginBearer`.
- `@tests/problem` (`tests/support/problem.ts`): provides `withoutInstance` for comparing error bodies.
- `@modules/users/tests/factories` (`src/modules/users/tests/factories.ts`): provides `createUser` and `userRepository`. The repository itself lives in `src/modules/users/repository.ts`.
- `../factories` (`src/modules/account/tests/factories.ts`): provides `mintSession`, which creates a session with a chosen `amr`.

## Notes
- Both OAuth-only tests use the same username and email (`oauthonly` / `oauth@example.com`). They are safe because each test runs against a reset DB through `setupTestDb`.
- The shared-budget test says arming 2FA (setup and confirm) does not spend the send budget. Only the two send routes count.
- The `log` transport is described in a comment as keeping mail where no caller can read it.
