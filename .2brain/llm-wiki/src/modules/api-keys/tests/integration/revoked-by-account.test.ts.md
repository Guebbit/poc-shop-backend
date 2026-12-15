---
source: src/modules/api-keys/tests/integration/revoked-by-account.test.ts
source_sha256: 7e1b7e23d428a774cc5fe94087de8631adae758047c59655c0d613f6636d7c36
context_sha256: 267ccc39f9a1e526be4f933e8475f4f14f3dd0a86661f672c197c08d40ae952f
generated_at: 2026-12-14T12:11:48.576160+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/api-keys/tests/integration/revoked-by-account.test.ts

## Purpose
HTTP-level integration tests showing that the `account` module emits `account.sessions_revoked` where the session epoch actually moves, and that the `api-keys` module reacts by revoking the keys a person minted. The event-handling logic itself is covered in `api-keys.contract.test.ts`. This file checks the emitting side end to end. It also checks that keys are only suspended, not revoked, while an account is scheduled for deletion.

## Key elements
- `setupTestDb()`: sets up the test database.
- `apiKeysModule.onRegistered?.()`: installs the credential resolver, as a real boot does once the module is enabled.
- `beforeEach`: sets `NODE_MAIL_TRANSPORT: 'log'` and `NODE_CORS_ORIGIN` to the `FRONTEND` origin (`https://app.example`).
- `adminWithKey()`: helper that creates a verified admin user. It mints a key through `mint` (`read:WebhookSubscription`, 7-day expiry) using a hand-built `TenantCallerContext`. It also logs in over HTTP. It returns `{ user, bearer, secret }`.
- `describe('keys end with the sessions that may be compromised')`:
  - Revoked: `DELETE /account/sessions` (log out everywhere), a completed password reset (`/account/password/reset/confirm`), and an email-change undo (`/account/email-change/undo`).
  - Not revoked: a replayed refresh token, which signs out all devices (the session rows are empty and the response is 401) but leaves the key alive. An ordinary password change (`POST /account/password`) also leaves it alive, because the owner proved the current password.
- `describe('keys wait out a scheduled account deletion')`: after `DELETE /account` (202), `credentialOf(secret)` is undefined and `resolveCredential` returns `{ miss: 'suspended' }`. After `/account/restore` with a planted token, the key works again.

## Relationships
- `tests/support/api.ts`, `cookies.ts`, `credentials.ts`, `environment.ts`: provide the HTTP client (`api`), `cookieHeader`, `credentialOf` (used to check whether a key still resolves) and `setEnvironment`.
- `@kernel/authentication` (`resolveCredential`): used directly to assert the `suspended` miss.
- `@kernel/outbox` (`settleOutboxNudges`): awaited after each action so the outbox relay delivers the event before the assertions run.
- `@modules/api-keys/module` and `services/api-keys`: the module's `onRegistered` hook and the `mint` service.
- `@modules/users/tests/factories` and `@modules/users/repository`: `createUser`, `userRepository`, and the password constants. `userRepository` is used to set `previousEmail` before the email-change undo test.
- `@modules/account/tests/factories`: `plantToken` (seeds reset, undo and restore tokens) and `sessionRowsOf`.
- `@kernel/access/tenant`, `@kernel/permissions`, `@types`: `DEPLOYMENT_TENANT_ID`, `permissionsOfRole('admin')` and `TenantCallerContext`, used to build the caller context for minting.

## Notes
- Events travel through the outbox, so each test calls `settleOutboxNudges()` before asserting.
- The replay test sets `NODE_TOKEN_ROTATION_GRACE_MS` to `'0'` after the first refresh. This makes the old token read as theft instead of a second tab.
- Key lifetime follows deliberate acts by the owner (log out everywhere, reset, undo). It does not follow browser sessions, because a stolen refresh token doesn't prove the key was seen.
