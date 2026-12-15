---
source: src/infrastructure/adapters/antibot-providers/altcha.ts
source_sha256: 759e393c7b8ba917e8529804bcf851b8ca3deedbf6ee8ccc5954e26d2be946b4
context_sha256: 201c6595522911c9ac6c2fba22340e9bf9c5733d123b6c7370da37320688080f
generated_at: 2026-12-14T10:45:43.665697+00:00
model: claude-code:claude-sonnet-5-5
---

# src/infrastructure/adapters/antibot-providers/altcha.ts

## Purpose
Self-hosted implementation of the human-challenge port using ALTCHA, a proof-of-work challenge that this server both issues and verifies. It avoids any vendor or third-party script (the reason to choose it over `turnstile`), at the cost of making the visitor's device do the work.

## Key elements
- `altchaProvider` (export): a `HumanChallengeProvider` named `'altcha'`.
  - `publicParameters(challengeUrl)` returns `{ challengeUrl }`. The widget needs no key, and the caller supplies the URL.
  - `issueChallenge` is `issue`.
  - `verify(token)` wraps `check`. Any error (missing secret, store failure) is logged with `logger.warn` and turned into `'refused'`.
- `issue`: calls altcha-lib `createChallenge` with PBKDF2/SHA-256, `cost` from `NODE_ANTIBOT_ALTCHA_COST`, a 300-second expiry (`TTL_SECONDS`), and the HMAC secret. It returns `{ parameters, signature }`, with `signature` defaulting to `''`.
- `check`: verifies a widget payload and enforces single use. Flow:
  1. Extract the challenge id. If there is none, return `'refused'`.
  2. Call `isSpent(id)`, a read-only check, so a replayed payload is refused early.
  3. Call altcha-lib `verify` (signature, expiry, the work itself).
  4. Call `claim(id)` only for a payload that verified.
  5. Return `'ok'` if the claim was won, otherwise `'refused'`.
- `signatureSecret`: reads `NODE_ANTIBOT_ALTCHA_SECRET` and throws if it is shorter than `ALTCHA_SECRET_MIN_LENGTH`.
- `payloadId` / `challengeIdOf`: base64-decode and JSON-parse the payload, then read the id. A `server` payload (has `verificationData`) uses `id`. A `client` payload uses `challenge.parameters.data.challengeId` (string or number), falling back to `nonce`. This is a copy of a reader that altcha-lib keeps private.

## Relationships
- `./index`: supplies the `HumanChallengeProvider` and `IssuedChallenge` types this file implements.
- `./altcha-store`: provides `isSpent` and `claim`, which back the single-use guarantee.
- `../antibot-verdict`: supplies the `RungVerdict` type (`'ok'` / `'refused'`).
- `@infrastructure/adapters/config`: provides `antibotConfig()` (secret and cost settings) and `ALTCHA_SECRET_MIN_LENGTH`.
- `@infrastructure/adapters/logger`: used to warn on verification failures.
- `@infrastructure/object-guards`: provides `isPlainObject` for untrusted payload parsing.
- `scripts/contracts/shared-rules-render.ts` and `src/infrastructure/http/validation-messages.ts` are graph neighbors, but this file shows no direct interaction with them.

## Notes
- PBKDF2 was chosen over Argon2id for portability. WebCrypto runs everywhere, while Argon2 is native only on Node 24.7+ and absent on Bun and Deno.
- The altcha-lib `verify` call is deliberately not given the store. The library would record the id itself after verifying, so `claim()` would find it already taken and refuse every valid payload.
- `signatureSecret()` is called inside the promise chain on purpose. A synchronous throw would escape the `.catch` and produce a 500 rather than a refusal.
- The secret is separate from login secrets, so rotating one does not invalidate in-flight challenges or the reverse.
- The `try/catch` in `payloadId` carries an eslint disable, because `atob` and `JSON.parse` only report failure by throwing.
- Stryker mutation-testing is disabled around the warn log.
- A higher `cost` taxes honest visitors as well as bots.
