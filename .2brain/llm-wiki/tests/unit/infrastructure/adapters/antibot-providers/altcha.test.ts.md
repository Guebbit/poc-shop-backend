---
source: tests/unit/infrastructure/adapters/antibot-providers/altcha.test.ts
source_sha256: f88b104abaa141d482c5ab6675bef4ba60dc6f4364a2c34c81ce8e6a8edf1253
context_sha256: 14b25e1094e5e7db4d75937f57a50cf551290a8a6185ecb8cc3d4e28179d4d95
generated_at: 2026-12-14T16:11:43.322586+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/adapters/antibot-providers/altcha.test.ts

## Purpose
Unit tests for the self-hosted Altcha antibot provider and its single-use record store. The provider tests act like a browser widget: they fetch a challenge, solve it with `altcha-lib`'s own solver, and submit the payload. They also cover the key refusal cases: a solution replayed, and a payload not signed by this server.

## Key elements
- **`beforeEach`**: sets `NODE_ANTIBOT_ALTCHA_SECRET` to a fixed signing secret and `NODE_ANTIBOT_ALTCHA_COST` to `'500'`. The cost is kept low so solving is fast; the comment says production defaults to 100_000.
- **`solvedPayload()`**: helper that calls `altchaProvider.issueChallenge()`, solves it with `solveChallenge({ challenge, deriveKey })` (PBKDF2), and returns `btoa(JSON.stringify({ challenge, solution }))`.
- **`describe('the altcha provider')`**:
  - `publicParameters` echoes the caller's challenge URL.
  - `issueChallenge` returns a signed challenge with cost 500 and algorithm `PBKDF2/SHA-256`.
  - `verify` returns `'ok'` for a genuine solution and `'refused'` for a second use of it.
  - Replay is refused both before the record is swept (+4 min) and after the challenge expires (+11 min), using fake timers.
  - Two concurrent verifications of one payload yield exactly one `'ok'` and one `'refused'`.
  - A payload verified after the secret changes is refused.
  - A missing secret gives `'refused'` rather than a throw.
  - A forged signature is refused and records nothing, so the genuine payload still verifies afterwards.
  - An unsigned server-style payload is refused and `isSpent` stays `false` for its id.
  - A payload with no `nonce` (no challenge id) is refused.
- **`describe('the single-use record')`**: tests `claim` and `isSpent` directly.
  - An id can be claimed once, then reports spent.
  - An id over 256 characters (257 in the test) counts as spent and cannot be claimed.
  - Records expire after 11 minutes, with the oldest swept from the front.

## Relationships
- `src/infrastructure/adapters/antibot-providers/altcha.ts`: provides `altchaProvider` (`publicParameters`, `issueChallenge`, `verify`), the main subject under test.
- `src/infrastructure/adapters/antibot-providers/altcha-store.ts`: provides `claim` and `isSpent`, tested both directly and through `verify`.
- `tests/support/environment.ts`: provides `setEnvironment`, imported as `@tests/environment`. It sets the secret and cost env vars per test.
- `scripts/contracts/shared-rules-render.ts`: no interaction is visible in this file.

## Notes
- The store is not reset between tests. The fake-timer tests start at `Date.now()` so earlier records don't look "from the future".
- Fake timers are always restored in `finally`.
- The forged-signature test reuses the same challenge id. This checks that the signature is verified before the id is claimed.
- Test data uses the `altcha-lib` API directly (`solveChallenge`, `altcha-lib/algorithms/pbkdf2`).
