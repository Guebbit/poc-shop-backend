---
source: src/modules/account/two-factor/totp.ts
generated_at: 2026-12-14T12:02:25.100674+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/two-factor/totp.ts

## Purpose
Pure crypto layer for TOTP two-factor: encrypting and decrypting TOTP secrets, building the enrollment URI, and verifying codes. It has no database access, so it can be unit-tested with fixed clocks and known secrets. The adapter that reads and writes the user document is the sibling module in the neighbor list (`src/modules/account/two-factor/methods/totp.ts`), which the file's own header names as `methods/totp.ts`.

## Key elements
- `totpBinding(methodId)`: returns the `SecretBinding` with purpose `'totp'` and AAD `users:twoFactorMethods.secret:<methodId>`. Re-encryption jobs also rewrap under this binding.
- `encryptTotpSecret(plaintext, methodId)`: encrypts a base32 secret with `encryptVersionedSecret`, using the TOTP key ring and the binding above.
- `decryptTotpSecret(stored, methodId)`: the inverse. It throws on a malformed format, wrong key, wrong key version, or tampering (auth tag mismatch).
- `buildOtpauthUri(secret, label)`: builds the `otpauth://` URI with otplib's `generateURI`. The frontend renders it as a QR code. The issuer is the display-name part of `NODE_SMTP_SENDER` (text before `<`), falling back to `'Account'`.
- `TotpVerification`: the result type `{ valid, timeStep? }`. `timeStep` is set only when the code is valid, and the caller should store it as the entry's `lastUsedStep`.
- `verifyTotpCode(secret, code, afterTimeStep?)`: async verification through otplib `verify`. Skew tolerance is ±30 s (one step). Codes at or before `afterTimeStep` are rejected as replays. Omit `afterTimeStep` on a first-ever verification, such as an enrollment confirm.

## Relationships
- `src/infrastructure/security/versioned-secret.ts`: supplies `encryptVersionedSecret`, `decryptVersionedSecret` and the `SecretBinding` type. It defines the ciphertext wire format.
- `src/modules/account/session/config.ts`: supplies `getTotpEncryptionKeyRing()`.
- `src/infrastructure/adapters/config.ts`: supplies `mailConfig()`, read for the issuer name.
- `src/modules/account/two-factor/methods/totp.ts`: the adapter built on this module.
- `src/modules/account/services/reencrypt.ts`, `src/modules/account/services/two-factor-enrollment.ts`, `src/modules/account/two-factor/index.ts`: neighbors in the dependency graph. The binding comment says re-encryption rewraps under `totpBinding`.
- `src/modules/account/tests/unit/two-factor.test.ts`, `src/modules/account/tests/integration/reencrypt.test.ts`, `tests/support/authenticator.ts`, `scenarios/users.ts`: test and support files linked to this module.

## Notes
- The AAD is the method entry's `_id`, so a ciphertext only decrypts on the entry it was written to. Copying it to another entry fails.
- Widening the tolerance weakens the six-digit code's guess resistance. It is not a harmless allowance for slow clocks.
- `verifyTotpCode` never rejects. otplib throws on malformed tokens such as the wrong length or non-digits, and the `.catch` turns that into `{ valid: false }`. The verification chain then goes on to try other factors, and a ten-character backup code always trips that guardrail.
- `timeStep` is read with an `'in'` check because `verify`'s return type is a TOTP/HOTP union. No `strategy` is passed, so it defaults to TOTP.
