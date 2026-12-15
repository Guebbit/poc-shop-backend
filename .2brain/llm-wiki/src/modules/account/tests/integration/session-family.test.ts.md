---
source: src/modules/account/tests/integration/session-family.test.ts
source_sha256: 1b3b4a50f571afaffc39917d2d6e503dd904c6fe89b453c24538999824eabd3b
context_sha256: e34ecc61474fdbf6c0e5771f44b714ba9a2fa447db6244ce8e4678d2263b9b69
generated_at: 2026-12-14T11:54:26.123447+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/session-family.test.ts

## Purpose
Integration tests that check a session keeps one stable id across refresh-token rotation. Each refresh creates a new token row, so an id taken from the row would go stale after the first rotation. "Log out that device" would then target the dead predecessor, report success, and leave the device signed in. The file also checks that reuse detection revokes the whole session family.

## Key elements
- `setupTestDb()` and a `beforeEach` that sets `NODE_MAIL_TRANSPORT` to `'outbox'`.
- `loginAs(email)` posts to `/account/login`. It returns a `bearer` Authorization value and the `__Host-session` refresh `cookie` header.
- `refresh(cookie)` posts to `/account/refresh` with that cookie.
- `sessionIds(bearer)` calls `GET /account/sessions` and returns the listed ids, sorted.
- `describe('a session id across a refresh rotation')`:
  - Checks that the id list is identical before and after a refresh, and that the refresh returns 200.
  - Creates two logins for one user. It reads the other device's id from the session list, where `current` is false. It then rotates that other device's cookie and revokes the id with `DELETE /account/sessions/:id`. The revoke returns 204. Refreshing the rotated cookie then returns 401, and the revoking device's own cookie still refreshes with 200.
- `describe('reuse detection with a session family')`:
  - Overrides the environment with `NODE_TOKEN_ROTATION_GRACE_MS=1000` and `NODE_TOKEN_REUSE_WINDOW_MS=600000`.
  - Freezes the clock and starts a session with `startSession(user.id, ['pwd'], RememberTier.short)`. It rotates once, then advances 5000 ms.
  - Replaying the superseded token must reject with `TokenReuseError`. Rotating the successor token must then also reject.
  - `afterEach` restores real timers with `jest.useRealTimers()`.

## Relationships
- `src/modules/account/session/jwt.ts` supplies `startSession`, `rotateRefreshToken` and `TokenReuseError`. The reuse test calls these directly, without HTTP.
- `src/modules/users/tests/factories.ts` supplies `createUser` and `PLAIN_PASSWORD`. Users are created verified, and the password is used for login.
- `src/types/index.ts` supplies `RememberTier`, imported as `@types`.
- `tests/support/http.ts` supplies `api()`, the request helper behind every HTTP call.
- `tests/support/cookies.ts` supplies `cookieHeader`, which extracts the `__Host-session` cookie from a response.
- `tests/support/environment.ts` supplies `setEnvironment` and `withEnvironmentOverrides`.
- `tests/support/clock.ts` supplies `freezeDate` and `advanceDate`.
- `tests/support/setup-test-db.ts` supplies `setupTestDb`.
- `tests/support/api.ts` is a graph neighbor, but this file does not import it directly.

## Notes
- The revoke test comments that the target id was read before the other device rotated. It must still identify that device afterwards.
- The reuse test replays the old token outside the grace window, which the file treats as theft. It expects that to revoke the rotated successor as well. The successor assertion is only `.rejects.toThrow()`, with no specific error type.
