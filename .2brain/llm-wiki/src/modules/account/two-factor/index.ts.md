---
source: src/modules/account/two-factor/index.ts
source_sha256: 32e4fd3c656c88a34dd7047a9318ca24c2fd8d25089ea08d72685c804b7574f8
context_sha256: d7608346bd0d310ba6bc5cda3a5bfe90f138b2f05e1aa1ee8b1c8361779c42c4
generated_at: 2026-12-14T12:01:20.002726+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/two-factor/index.ts

## Purpose
Barrel file for the two-factor module. It re-exports the method registry that the account services drive, plus the pure crypto and policy helpers (backup codes, delivered codes, lockout constants, TOTP) that unit tests and the admin recovery path import directly.

## Key elements
- **Registry** (`./registry`): `availableTwoFactorMethods`, `orderedEntries`, `twoFactorMethod`, and the types `FactorCheck`, `MethodEligibility`, `TwoFactorMethodHandler`.
- **Backup codes** (`./backup-codes`): `BACKUP_CODE_COUNT`, `generateBackupCodes`, `generateBackupCodeSalt`, `hashBackupCode`, `hashBackupCodes`.
- **Delivered codes** (`./delivered-codes`): `DELIVERED_CODE_MAX_ATTEMPTS`, `DELIVERED_CODE_RESEND_SECONDS`, `DELIVERED_CODE_TTL_MS`, `armDeliveredCode`, `checkDeliveredCode`, `deliveryCooldownRemaining`, `generateDeliveredCode`, `hashDeliveredCode`, and the type `DeliveredCodeVerdict`.
- **`verifyDeliveredCode`** (`./delivered-code-verify`): verifies a delivered code.
- **`cleanTypedCode`** (`./typed-code`): cleans or normalizes a typed code.
- **Lockout** (`./lockout`): `MFA_LOCK_MAX_MS`, `MFA_LOCK_MS`, `MFA_LOCK_POLICY`, `MFA_MAX_FAILURES`, `MFA_MAX_TOTAL_FAILURES`, `lockLengthMs`.
- **TOTP** (`./totp`): `buildOtpauthUri`, `decryptTotpSecret`, `encryptTotpSecret`, `verifyTotpCode`, and the type `TotpVerification`.

## Relationships
- Re-exports from `registry.ts`, `backup-codes.ts`, `delivered-codes.ts`, `delivered-code-verify.ts`, `lockout.ts`, `totp.ts` and `typed-code`. These are the module's implementation files.
- The services in `src/modules/account/services/` (`reauth.ts`, `two-factor-enrollment.ts`, `two-factor-lockout.ts`, `two-factor-outcomes.ts`) are neighbors in the dependency graph. The file's doc comment says the registry is what the services drive.
- The unit and integration tests in `src/modules/account/tests/` (including `two-factor.test.ts`, `two-factor-outcomes.test.ts`, `two-factor-concurrency.test.ts` and `code-normalization-conformance.test.ts`) are also graph neighbors. The doc comment says the unit suites use the crypto helpers directly.

## Notes
- The file contains no logic of its own. It only re-exports, so behavior lives in the underlying files.
- `./typed-code` is re-exported here, but it is not in the listed graph neighbors.
