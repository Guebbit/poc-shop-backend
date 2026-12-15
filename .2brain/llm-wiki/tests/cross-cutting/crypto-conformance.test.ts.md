---
source: tests/cross-cutting/crypto-conformance.test.ts
source_sha256: a66fe3563c7acdd0dc0959e0e3dde507ce29ec7d02c0784b065157f9b931397a
context_sha256: 062b2071df8b31cfce6fb0cf0773d9a51656eb2f2b9f886004b04e54fe420db3
generated_at: 2026-12-14T15:24:52.696277+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/cross-cutting/crypto-conformance.test.ts

## Purpose
Conformance test that runs the shared cases in `shared/cases/crypto.cases.yaml` against this repository's crypto primitives. The cases are the ones the PHP twin's crypto must answer identically, so both implementations are checked against the same expected values.

## Key elements
- `cryptoCase`: a zod discriminated union on `kind`. Each variant extends `caseBase` from `@tests/cases`:
  - `pseudonym`: `root`, `purpose` (`log`, `rate-limit` or `idempotency`), `value`, expected `digest`.
  - `subkey`: `root`, `info`, expected `key`.
  - `key-label`: `key`, expected `label`.
  - `decrypt`: `ring` (array of strings), `purpose` (`pii`, `totp` or `webhook-secret`), `aad`, `stored`, and `expect`.
- `describeCases('crypto', cryptoCase, ...)`: runs the handler once per case, switching on `one.kind`:
  - `pseudonym`: sets `NODE_PSEUDONYM_KEY` to `root` via `setEnvironment`, then expects `pseudonymise(purpose, value)` to equal `digest`.
  - `subkey`: expects `deriveSubkey(root, info).export().toString('hex')` to equal `key`.
  - `key-label`: expects `parseVersionedKeyRing(key)[0].version` to equal `label`.
  - `decrypt`: joins `ring` with commas, parses it with `parseVersionedKeyRing`, and calls `decryptVersionedSecret(stored, ring, { purpose, aad }, 'shared case')`. If `expect` is `'reject'`, the call must throw. Otherwise the result must equal `expect`.

## Relationships
- `src/infrastructure/security/pseudonymise.ts`: provides `pseudonymise`, which the `pseudonym` cases exercise.
- `src/infrastructure/security/subkey.ts`: provides `deriveSubkey`, which the `subkey` cases exercise.
- `src/infrastructure/security/versioned-secret.ts`: provides `parseVersionedKeyRing` and `decryptVersionedSecret`, used by the `key-label` and `decrypt` cases.
- `tests/support/cases.ts`: provides `caseBase` and `describeCases`, which load and run the cases.
- `tests/support/environment.ts`: provides `setEnvironment`, used to set the pseudonym root key.

## Notes
- The `'reject'` sentinel in `expect` is how the shared cases say a stored secret must fail to decrypt.
- Only the `pseudonym` cases set environment state (`NODE_PSEUDONYM_KEY`). The file does not reset it, so any reset is up to the test support code.
- The import aliases `@tests/environment` and `@tests/cases` map to `tests/support/environment.ts` and `tests/support/cases.ts`.
