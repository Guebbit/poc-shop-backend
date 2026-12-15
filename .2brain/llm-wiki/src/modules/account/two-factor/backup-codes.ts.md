---
source: src/modules/account/two-factor/backup-codes.ts
source_sha256: c6c69b74878aca694b9a4c63c2fe9c73d16271c22d84132fa47875c5d4f1032f
context_sha256: a601c7ea7d4ad3227c7dda8aea8abafa6931b923035d2892b4bcdcf70277c8cd
generated_at: 2026-12-14T12:00:58.111800+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/two-factor/backup-codes.ts

## Purpose
Generates and hashes one-time backup codes, the recovery path shared by every two-factor method. Because they recover the account rather than a single factor, they are minted when an account arms a method while holding none, and shown to the user only once.

## Key elements
- `BACKUP_CODE_COUNT` (10): number of codes per account.
- `generateBackupCodes()`: returns 10 fresh plaintext codes. Each is 5 random bytes, hex-encoded (40 bits). The plaintext is never stored.
- `generateBackupCodeSalt()`: returns a 16-byte random salt, hex-encoded. It is minted once per set of codes.
- `hashBackupCode(code, salt)`: returns the scrypt digest (64-byte output, hex) of one code under the given salt. This is the stored form and goes in `twoFactorBackupCodes`.
- `hashBackupCodes(codes, salt)`: maps `hashBackupCode` over a whole set using the same salt.

## Relationships
The neighbor files were not available to inspect, so only the usage stated in this file's own comments is recorded:
- The salt is described as the account's `twoFactorBackupCodeSalt`, and the digests as `twoFactorBackupCodes`. These are storage fields on the account.
- `src/modules/account/two-factor/index.ts`, `src/modules/account/services/two-factor-enrollment.ts`, `src/modules/account/services/two-factor-lockout.ts`, and the unit and integration tests sit next to this file in the dependency graph. The file itself does not show how they use it.

## Notes
- **One salt per user, not per code.** The code comments give the reason: a per-code salt would force up to `BACKUP_CODE_COUNT` scrypt calls on a single login attempt. That would make the recovery door a cheap CPU-burner.
- **Why scrypt rather than a plain hash.** At 40 bits, the codes fall well short of NIST 800-63B's 112-bit threshold for look-up secrets stored with a plain hash. So storage has to supply the strength. Otherwise a database dump could be cracked on a single GPU in minutes.
- `scryptSync` is synchronous and blocks the event loop. `hashBackupCodes` calls it once per code, 10 times for a full set.
- This file has no verification or comparison function. Callers must hash the typed code with the stored salt themselves.
