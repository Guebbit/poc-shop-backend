---
source: src/modules/account/tests/integration/revocation-causes.test.ts
source_sha256: 89e87f340371c77c3f5b6c41f7c96631a4311fe5d00ff89886443fefbb4591d6
context_sha256: 531f86e8b9b5dcf9af643a9c46ee6ffb995ce71e3eac6716ff060b1bb09f5d65
generated_at: 2026-12-14T11:52:53.297590+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/revocation-causes.test.ts

## Purpose
Integration test that fires every `RevocationCause` through its real HTTP (or token-level) entry point and checks what session revocation did. Expected behavior per cause is written out in this file rather than read from the production `REVOCATION` table, so a wrong row in that table fails the test. Because the expectations are typed `Record<RevocationCause, …>`, a new cause without a row here does not compile.

## Key elements
- `MODES` / `sessionMode`: the two session modes (`jwt`, `cookie`). `describe.each` sets `NODE_SESSION_MODE` and the module-level `sessionMode` for each.
- `loginAs(email)`: logs in via `/account/login` and returns a bearer header plus, in `jwt` mode, the `__Host-session` refresh cookie as a `Cookie` header. In `cookie` mode it logs in with `transport: 'bearer'`.
- `Scenario` / `Trigger`: a trigger builds a scenario (`userId`, the other device's `victim` bearer, and a `fire()` function).
- `accountWithVictim(email)`: creates a verified user, plants a pending `verify` token, and signs in a victim device.
- `viaPasswordChange`, `viaPasswordReset`, `viaLogoutAll`, `viaEmailConfirm`, `viaEmailUndo`, `viaTwoFactorConfirm`, `viaBan`, `viaDeletion`, `viaRefreshReuse`: one trigger per cause.
- `TRIGGERS`: maps each cause to its trigger.
- `EXPECTED`: per cause, the flags `pending` (verification links purged), `announce` (an `account.sessions_revoked` outbox event is written) and `callerKeeps` (the caller keeps one live session).
- `works(bearer)`: true if `GET /account` returns 200.
- `JWT_ONLY`: causes skipped in `cookie` mode (currently `refresh-reuse`).
- The test body, run for every mode and cause, does the following:
  1. It fires the cause.
  2. It settles the outbox nudges.
  3. It asserts the victim bearer is dead.
  4. It checks the user's session rows: 1 if `callerKeeps`, otherwise 0.
  5. It checks that the `verify` token survives only when `!pending`.
  6. It checks that the outbox events equal `[{ userId, reason: cause }]` if `announce`, otherwise `[]`.

## Relationships
- `src/modules/account/domain/revocation.ts`: supplies the `RevocationCause` type that keys `TRIGGERS` and `EXPECTED`.
- `src/modules/account/session/jwt.ts`: `startSession`, `rotateRefreshToken` and `TokenReuseError` drive the refresh-reuse scenario directly.
- `src/kernel/outbox.ts`: `outboxEventModel` and `settleOutboxNudges` let the test read the announced events.
- `src/modules/account/tests/factories.ts`: `plantToken`, `sessionRowsOf` and `tokenTypesOf` seed and inspect token and session state.
- `src/modules/users/tests/factories.ts`: `createUser`, `userRepository` and the password constants.
- `src/modules/users/repository.ts`: the `userRepository` from the users factories is used to set `pendingEmail` and `previousEmail` via `updateMany`.
- `tests/support` helpers: `api` and `authenticateAs` (`http.ts`), `setupTestDb` (`setup-test-db.ts`), `setEnvironment` (`environment.ts`), `codeFor` (`totp.ts`, used to confirm 2FA setup) and `cookieHeader` (`cookies.ts`).
- `src/modules/account/tests/unit/family-liveness.test.ts` is only a graph neighbor. This file does not reference it.

## Notes
- The environment is set to `NODE_MAIL_TRANSPORT: 'outbox'`, a 1 ms refresh grace and a 600000 ms reuse window.
- The test sleeps 1100 ms (`PAST_THE_SECOND_MS`) before firing so already-minted tokens fall before the revocation epoch, which is set at one-second granularity.
- `refresh-reuse` sleeps 20 ms so the replay lands past the grace window, then expects `TokenReuseError`.
- `viaBan` authenticates as an `admin` and calls `POST /users/:id/deactivate`.
- The expected table references `docs/modules/account-sessions.md#revocation`.
