---
source: tests/support/authenticator.ts
source_sha256: ce79845d26d0303fbc90c88c97c70f797e799691757578ee695a099b59b1e979
context_sha256: 9c9ce700795a01136a632ab114112bfe38cb72f29697a0a9b5c6946a33ca3b42
generated_at: 2026-12-14T15:57:42.036346+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/support/authenticator.ts

## Purpose
Test helper that gives staff test accounts an authenticator app (TOTP second factor). A staff role grants nothing until an authenticator is armed, so suites that sign in with a role need one. The authenticator is written straight onto the user document with a fixed secret, and the login's second step is answered with a code computed from that secret.

## Key elements
- `TEST_AUTHENTICATOR_SECRET`: the fixed base32 secret (160 bits) shared by all test authenticators.
- `armAuthenticator(userId, secret?)`: loads the account with credentials via `accountUserService.findByIdWithCredentials` and pushes one enrolled `totp` entry onto `twoFactorMethods`. The entry's secret is encrypted with `encryptTotpSecret`, keyed by the entry's own new ObjectId. It then saves through `accountUserService.persistTwoFactorWrite`. Throws if the account does not exist.
- `armStaffAuthenticator(email)`: arms the account only if it holds a staff role and has no authenticator yet. Returns whether the account is armed afterwards. It returns `false` for an unknown email or a non-staff account, and `true` immediately if `authenticatorEnabledAt` is already set.
- `withLoginCode(email, spend)`: computes a code with `codeFor(TEST_AUTHENTICATOR_SECRET, 0)` and passes it to `spend`, which performs the login's second step. Afterwards it unsets `lastUsedStep` on every `twoFactorMethods` entry for that email and returns the result of `spend`.

## Relationships
- `@modules/users/friends/account` (`accountUserService`): used to load the user and persist the two-factor write.
- `@modules/account/two-factor/totp`: supplies `encryptTotpSecret`, so the armed entry matches the production storage format.
- `@modules/access` (`src/modules/access/index.ts`) and `@kernel/access/tenant` (`DEPLOYMENT_TENANT_ID`): used to decide whether an account has a tenant or platform role.
- `@modules/users/tests/factories` (`userRepository`): used to look up users by email and to clear `lastUsedStep`.
- `./totp` (`codeFor`): computes the one-time code from the secret.
- Consumers include `tests/integration/staff-second-factor.test.ts` and `src/modules/api-keys/tests/integration/api-keys.test.ts`.

## Notes
- `withLoginCode` clears `lastUsedStep` because replay protection rejects a repeated time step, and a suite signs the same account in many times within one 30-second step.
- `armStaffAuthenticator` is meant for suites that created the account with `createUser(…, 'manager')` and expect it to already be armed.
- The helpers bypass the enrolment flow and write the document directly, but they mimic its shape: an encrypted `totp` entry plus the derived flags.
