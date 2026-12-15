---
source: src/modules/account/tests/unit/two-factor.test.ts
source_sha256: 626a2a3a25ed5a26820a5394f9949140360a6356638193be73e948988365fc83
context_sha256: ab410c8be48aa64330bbf77560798486d7119195bc417badf37f13d40541bf6d
generated_at: 2026-12-14T12:00:46.304314+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/unit/two-factor.test.ts

## Purpose
Unit tests for the pure layers of `account/two-factor/`, with no database involved. They cover TOTP secret encryption, otpauth URI building, TOTP verification against fixed clocks, backup-code generation and salted hashing, the delivered-code machinery (TTL, resend cooldown, attempt ceiling) driven by an injected `Date`, and the initial value of the disable metric.

## Key elements
- **`TOTP secret encryption`**: checks that `encryptTotpSecret` and `decryptTotpSecret` round-trip a secret. It also checks that decrypting under a different method id throws, so a secret copied onto another method entry is refused. The crypto and version-mismatch behavior is tested elsewhere (`versioned-secret.test.ts`); this block only covers the wiring.
- **`buildOtpauthUri`**: the URI starts with `otpauth://totp/`, contains the URL-encoded account (`person%40example.com`) and contains the secret.
- **`verifyTotpCode`**: uses `FIXED_EPOCH_SECONDS` (2030-01-01) with `otplib`'s `generate` and `jest.useFakeTimers().setSystemTime`. It covers three cases:
  - A code for the current step is accepted.
  - A code generated an hour away is rejected.
  - A replay is rejected once `afterTimeStep` is set to the step already matched (`first.timeStep`).
- **`backup codes`**: `generateBackupCodes` returns `BACKUP_CODE_COUNT` distinct codes, and `generateBackupCodeSalt` returns a fresh salt on each call. `hashBackupCode` is deterministic for the same code and salt. It differs across codes and across salts.
- **`delivered codes`**:
  - `generateDeliveredCode` is checked over 200 draws to produce six-digit, zero-padded codes.
  - A table-driven `it.each` runs `checkDeliveredCode` against `armDeliveredCode`d records and expects `match`, `miss`, `none` or `expired`. It covers the attempt ceiling (`DELIVERED_CODE_MAX_ATTEMPTS`) and the expiry boundary (`DELIVERED_CODE_TTL_MS` ±1).
  - `checkDeliveredCode` returns `none` when nothing is armed or the expiry is missing.
  - A check does not mutate the record: `codeHash` stays set and `codeAttempts` stays 0.
  - `deliveryCooldownRemaining` returns `DELIVERED_CODE_RESEND_SECONDS` right after arming, 0 once that time has elapsed, and 0 if nothing was ever sent.
  - `codeHash` equals `hashDeliveredCode('123456')`. It does not contain the digits and does not equal a bare SHA-256.
  - The digest is not an HMAC under the raw AES key from `getTotpEncryptionKeyRing()[0].key`.
- **`the disable counter`**: reads `getPrometheusMetrics()` and expects `auth_two_factor_disable_total{method="totp",status="failure"} 0` to already be present.
- **Helpers**: `entry()` builds a bare `{ method: 'email' }` `TwoFactorMethodRecord`. `now` is a fixed `Date` (2026-09-04T12:00:00Z).

## Relationships
- Imports everything under test from `src/modules/account/two-factor/index.ts`, which re-exports the code from `src/modules/account/two-factor/totp.ts`, `src/modules/account/two-factor/backup-codes.ts` and `src/modules/account/two-factor/delivered-codes.ts`.
- Side-effect imports `src/modules/account/two-factor/registry.ts`. The disable-counter test depends on it, since the metric must already be registered.
- Uses `getTotpEncryptionKeyRing` from `src/modules/account/session/config.ts` to prove the delivered-code MAC is not keyed with the raw AES key.
- Uses `getPrometheusMetrics` from `src/infrastructure/observability/metrics-registry.ts` for the counter test.
- Uses the `TwoFactorMethodRecord` type from `@modules/users` (`src/modules/users/index.ts`, `src/modules/users/model.ts`).
- The integration tests (`src/modules/account/tests/integration/two-factor-trail.test.ts`, `src/modules/delivery/tests/integration/service.test.ts`) and the webhooks fixture (`src/modules/webhooks/tests/verify-signature.fixture.ts`) are listed as graph neighbors. This file does not reference them directly.

## Notes
- Time is never read from the wall clock. TOTP tests use Jest fake timers, restored in `finally`, and delivered-code tests pass an explicit `Date`.
- The test code is generated independently of `verifyTotpCode`, as a real authenticator would produce it.
- The tests assume `NODE_TOTP_ENCRYPTION_KEY` is configured, because the keyed-digest and key-ring checks depend on it.
