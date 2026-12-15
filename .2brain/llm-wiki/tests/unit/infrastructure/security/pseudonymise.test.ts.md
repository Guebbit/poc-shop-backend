---
source: tests/unit/infrastructure/security/pseudonymise.test.ts
source_sha256: 2a7ec6d7246428a36e198690286cb2f1efd3f9e8eb1f9349cac10f325e67a4e1
context_sha256: fa2d90b940883057029183eb239aa8c3aa11344e835c1d1b6a34680d07780051
generated_at: 2026-12-14T16:31:00.153873+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/infrastructure/security/pseudonymise.test.ts

## Purpose
Unit tests for `pseudonymise`, verifying that its output is stable, keyed by a root secret, and separated per purpose. It guards the properties that make the digests safe to use as pseudonyms (for example in logs, rate-limit keys and idempotency keys).

## Key elements
- `describe('pseudonymise')` with a `beforeEach` that sets `NODE_PSEUDONYM_KEY` to `'a-root-secret-for-tests'` through `setEnvironment`.
- **Stability and format**: the same `(purpose, value)` pair gives the same digest, which matches `/^[\da-f]{64}$/` (a full 64-hex HMAC-SHA256).
- **Value sensitivity**: different values under the same purpose give different digests.
- **Purpose separation**: the purposes `log`, `rate-limit` and `idempotency` give three distinct digests for the same value.
- **Root-secret sensitivity**: changing `NODE_PSEUDONYM_KEY` changes the digest for the same input.
- **Not a naive hash**: the digest differs from a plain `sha256('x')` and from a single-key `HMAC-SHA256(rootSecret, 'x')`. The implementation therefore does something more than either, and the tests do not say what.
- **Fail closed**: with `NODE_PSEUDONYM_KEY` set to `undefined`, `pseudonymise('log', 'x')` throws an error matching `/NODE_PSEUDONYM_KEY is not set/u`. It does not fall back to a built-in key.

## Relationships
- Tests `pseudonymise(purpose, value)` from `@infrastructure/security/pseudonymise` (`src/infrastructure/security/pseudonymise.ts`).
- Uses `setEnvironment` from `@tests/environment`, which corresponds to `tests/support/environment.ts`. The tests use it to set and unset `NODE_PSEUDONYM_KEY` between and within cases.
- Uses `node:crypto` (`createHash`, `createHmac`) only to compute the reference digests that the output must not equal.

## Notes
- The tests read the secret from the environment on each call. Changing it mid-test takes effect immediately, and the root-secret and unset cases rely on this.
- `describe`, `it`, `expect` and `beforeEach` are used without imports, so they come from global test-runner configuration.
