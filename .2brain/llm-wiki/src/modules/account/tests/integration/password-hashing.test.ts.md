---
source: src/modules/account/tests/integration/password-hashing.test.ts
source_sha256: f25f369e3369ab3b94a98f055e220f4eb49370fc26719504edf5cbc05a44e265
context_sha256: baeb66c55d2c2851d90cef1e909bd084ac8059357c9b7b2b0c5dbd9676c1d122
generated_at: 2026-12-14T11:51:31.056667+00:00
model: claude-code:claude-sonnet-5-5
---

# src/modules/account/tests/integration/password-hashing.test.ts

## Purpose
Integration tests covering how password hashing interacts with the account flows. They check three behaviors: a login attempt for an unknown address still performs one argon2id verification (a decoy hash), long passwords are compared in full rather than truncated, and password strength is governed by length alone (no character-class mix required).

## Key elements
- **`setupTestDb()`**: called at module level to prepare the test database.
- **`login with an unknown address`**: spies on `accountUserService.verifyPassword` and logs in as `nobody@example.com`. It expects `success` to be `false`, exactly one `verifyPassword` call, and a second argument (the hash) matching the prefix `$argon2id$v=19$m=19456,t=2,p=1$`. A miss therefore costs about what a wrong password costs.
- **`a long password`**: creates a user whose password is a 80-character `'L0ng-pass!'.repeat(8)` prefix plus `-the-real-ending`. Login with the real password succeeds. Login with the same first 72 bytes but a different ending fails, so bcrypt-style truncation does not occur.
- **`the password shape`**: creates a user with `PLAIN_PASSWORD`, then changes the password to `PASSPHRASE_PASSWORD` (a long, all-lowercase passphrase) using the current password. It expects both the change and a subsequent login to succeed.

## Relationships
- `src/modules/account/services/index.ts`: provides `accountService`, the account flows under test (login and password change with the current password).
- `src/modules/users/friends/account.ts`: provides `accountUserService`, whose `verifyPassword` is spied on to inspect the hash used for the decoy.
- `src/modules/users/tests/factories.ts`: provides `createUser`, `PLAIN_PASSWORD`, and `PASSPHRASE_PASSWORD`.
- `tests/support/callers.ts`: provides `testCallerContext`, passed to the password change call.
- `tests/support/setup-test-db.ts`: provides `setupTestDb`.

## Notes
- The unknown-address test uses `jest.spyOn` without restoring the spy in this file. Whether spies are reset between tests depends on the Jest config, which isn't visible here.
- The unknown-address test asserts the exact argon2id parameters (`m=19456,t=2,p=1`), so changing the hashing configuration will break it.
- The 72-byte figure in the long-password test name refers to the point where the old truncation would have cut the password. The test only checks that the full password is compared.
