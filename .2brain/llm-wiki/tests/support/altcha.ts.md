---
source: tests/support/altcha.ts
source_sha256: d283b463bd2c3bfe6f3e6e52bd4a3bd71d65d8bb963ecb3adb81be2efde36c39
context_sha256: d852f0db9986f2df57f0e37925c0e5ce4d28ecfd5f63cf288e3f5f16ba3e6152
generated_at: 2026-12-14T15:57:24.810205+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/altcha.ts

## Purpose
Test helper that enables the self-hosted ALTCHA human check and solves its challenge the way a browser widget would: fetch a challenge, do the proof-of-work, and return the answer in the header that guarded calls read. It lets integration tests pass antibot-protected routes cheaply.

## Key elements
- `useAltcha()`: calls `setEnvironment` with `NODE_ANTIBOT_PROVIDER: 'altcha'`, a fixed test signing secret, and a low `NODE_ANTIBOT_ALTCHA_COST` of `'500'` so solving takes milliseconds. Meant for `beforeEach`, since environment overrides reset per case.
- `solvedChallenge()`: async. GETs `/antibot/challenge` through `api()`, parses the body with `bodyOf` against `GetAntibotChallenge200Response`, solves it with `solveChallenge` from `altcha-lib` using the PBKDF2 `deriveKey`, and returns `{ 'antibot-challenge-token': btoa(JSON.stringify({ challenge, solution })) }`.
- `CHALLENGE_HEADER` (private): the header name `antibot-challenge-token`.

## Relationships
- `./http`: supplies `api()`, used to request the challenge.
- `./body-of`: `bodyOf` validates the challenge response body.
- `./environment`: `setEnvironment` applies the ALTCHA configuration.
- Consumers named in the graph are `an-accounts-whole-security-life.test.ts` and `stale-bearer-public-routes-shop.test.ts`. They would use these helpers to get past guarded calls.

## Notes
- A solution is good for one call, so call `solvedChallenge()` once per guarded request.
- The returned object is a header record, so spread or merge it into the request's headers.
- The reduced cost and fixed secret are test-only settings.
