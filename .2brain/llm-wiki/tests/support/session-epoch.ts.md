---
source: tests/support/session-epoch.ts
source_sha256: a8e182fc686f7e1ba82a2300e7439dabbaec38df57a23bf86f20e32d1d690d81
context_sha256: e0fbf450a1e0789e66dfe626943eef632ddd67a0e9b816fd3525832e2b1292b7
generated_at: 2026-12-14T16:05:21.629226+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/session-epoch.ts

## Purpose
Test helper for suites that exercise 2FA factors rather than the session-token swap. A 2FA factor change moves `tokensValidAfter` and ends every session row, which invalidates the access token the test logged in with. `forgetSessionEpoch` undoes that so the original login bearer keeps working. The epoch behavior itself is tested elsewhere, in `src/modules/account/tests/integration/session-epoch.test.ts`.

## Key elements
- `forgetSessionEpoch(bearer: string): Promise<unknown>` is the only export.
  - It accepts the bearer with or without a `Bearer ` prefix (case-insensitive) and decodes the JWT with `jose`'s `decodeJwt`. `sub` is the user id and `sid` is the session family id.
  - It unsets `tokensValidAfter` on every user, using `userRepository.updateMany({}, ...)`.
  - It calls `sessionRepository.familyActivity(id, sid, 'jwt', now)`. If there is no active session for that family, it inserts a new `jwt`-mode session row with the same `userId` and `familyId`, a random `tokenHash`, `startedAt` set to now and `expiresAt` one hour later (`HOUR_MS`).

## Relationships
- `src/modules/users/tests/factories.ts` provides `userRepository`, which clears the epoch.
- `src/modules/account/repository.ts` provides `sessionRepository`, which supplies `familyActivity` and `insert` for restoring the session family.
- `src/domain-primitives/time.ts` provides `HOUR_MS` for the restored session's lifetime.
- The listed integration tests (account two-factor, step-up OTP, link-crash-window, session-remint-amr, API-key revocation by authenticator removal, and `tests/integration/staff-second-factor.test.ts`) are the consumers. They call this helper after a factor change so their login bearer stays valid.

## Notes
- The epoch reset is global: it clears `tokensValidAfter` for all users, not only the bearer's user.
- The session row it inserts is synthetic. Its `tokenHash` is random, so it only makes the family look live and does not correspond to any real refresh token.
- The bearer is decoded but not verified.
