---
source: src/modules/account/two-factor/totp.ts
source_sha256: 5f72e6b47ff655bce4b4fb601e38e511c617eaed87774aac0cd032c3f56ab047
context_sha256: a448688f016f2f4296350eb3387710f19b2871350da46ad686628ee3268efde0
generated_at: 2026-12-15T06:11:26.976947+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/two-factor/totp.ts

## Purpose
Pure crypto and verification logic for TOTP (authenticator-app) two-factor methods: encrypting and decrypting the stored secret, building the enrollment URI, and verifying codes. It does no database access, so it can be unit-tested with fixed clocks and known secrets. `src/modules/account/two-factor/methods/totp.ts` is the adapter that reads and writes the user document.

## Key elements
- `totpBinding(methodId)`: returns a `SecretBinding` with purpose `'totp'` and AAD `users:twoFactorMethods.secret:<methodId>`. Re-encryption jobs also use it to rewrap secrets.
- `encryptTotpSecret(plaintext, methodId)`: encrypts a base32 secret with `encryptVersionedSecret` and the TOTP key ring. The method entry's `_id` is the AAD, so the ciphertext only decrypts on that entry.
- `decryptTotpSecret(stored, methodId)`: the inverse. It throws on a malformed format, a wrong key or version, or a failed auth tag.
- `buildOtpauthUri(secret, label)`: builds the `otpauth://` URI with otplib's `generateURI`. The frontend renders it as a QR code. The issuer is the display-name part of `NODE_SMTP_SENDER` (text before `<`), falling back to `'Account'`.
- `TotpVerification`: the result type `{ valid, timeStep? }`. `timeStep` is present only when the code is valid, and the caller stores it as the entry's `lastUsedStep`.
- `verifyTotpCode(secret, code, afterTimeStep?)`: async check via otplib `verify`. It allows ±30 s of skew and rejects any step at or before `afterTimeStep` (replay protection). `afterTimeStep` is left `undefined` on the first verification, at enrollment confirm.

## Relationships
- `src/infrastructure/security/versioned-secret.ts`: supplies `encryptVersionedSecret`, `decryptVersionedSecret` and the `SecretBinding` type. This file only supplies the binding and the key ring.
- `src/modules/account/session/config.ts`: supplies `getTotpEncryptionKeyRing()`.
- `src/infrastructure/adapters/config.ts`: supplies `mailConfig()`, which is read for the issuer name.
- `src/modules/account/two-factor/methods/totp.ts`: the adapter that persists secrets and `lastUsedStep` and builds on these functions.
- `src/modules/account/services/reencrypt.ts` and `src/modules/account/services/two-factor-enrollment.ts`: related services in the graph. The doc comments name re-encryption (via `totpBinding`) and enrollment confirm as consumers.
- `src/modules/account/two-factor/index.ts`: sibling module entry point.
- `src/modules/account/tests/unit/two-factor.test.ts`, `src/modules/account/tests/integration/reencrypt.test.ts`, `tests/support/authenticator.ts` and `scenarios/users.ts`: test and scenario code that exercises or supports TOTP.

## Notes
- Tolerance is deliberately one step either side. The code comments say widening it weakens the six-digit code's guesswork cost.
- `verifyTotpCode` never rejects. otplib's `verify` throws on a malformed token (wrong length or non-digits), and that is caught and returned as `{ valid: false }`. This matters because the verification chain goes on to try other factors, and a ten-character backup code always fails the TOTP shape check.
- The `timeStep` read uses an `'in'` check because otplib's result type is a TOTP/HOTP union. No `strategy` is passed, so it defaults to TOTP.
- Changing the AAD format in `totpBinding` would break decryption of existing stored secrets.
