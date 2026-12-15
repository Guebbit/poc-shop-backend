---
source: tests/unit/scenarios/accounts.test.ts
source_sha256: 9aaeba8cb74c0970586e0156cf543726e2746db05bd2706ad5e12a86ba5ad52e
context_sha256: 1019f766a9d2a095beec9260ca9c108b95a66acb185922dd29674b3c58110352
generated_at: 2026-12-14T16:34:18.829562+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/unit/scenarios/accounts.test.ts

## Purpose
Unit tests for `scenarios/accounts.ts`, which defines the named demo identities (admin, user, staff, and persona accounts) and the env vars that override their passwords. The tests check that seeded passwords satisfy the signup password policy, that env overrides work per account, and that the published `seedCredentials` match what the accounts are seeded with. The paired frontend's e2e suite logs in using these credentials via `GET /__test/scenario`. The file is marked `// requires-module: account`.

## Key elements
- `satisfiesPolicy(password)`: runs a password through `SignupBody.shape.password.safeParse`, the policy every password-setting endpoint enforces.
- `reloadWith(admin, user)`: sets `NODE_SEED_ADMIN_PASSWORD` and `NODE_SEED_USER_PASSWORD` through `setEnvironment`, calls `jest.resetModules()`, and re-imports `@scenarios/accounts` so the module-scope constants re-evaluate.
- `afterEach`: calls `jest.resetModules()` after each case.
- **"the demo identities"**: admin and user have different emails.
- **"the seeded passwords"**:
  - Both fallbacks satisfy the policy.
  - With neither env var set, the values are non-empty and pass the policy.
  - Each password comes from its own env var.
  - Overriding one account leaves the other at its fallback.
- **"seedCredentials"**:
  - The admin and user entries are exactly the expected email, password and (for admin) TOTP secret: `root@root.it` and `customer@example.com`.
  - The personas `unverified`, `twoFactor`, `pendingEmail` and `banned` are published with policy-compliant passwords.
  - The staff accounts `manager`, `support` and `operator` have policy-compliant passwords, and `operator` uses `operator@example.com`.
  - Every staff login (`admin`, `editor`, `moderator`, `manager`, `support`, `operator`) carries `SEED_STAFF_TOTP_SECRET`, and `user` has no `totpSecret`.
  - `twoFactor.backupCodes` equals `SEED_TWO_FACTOR_BACKUP_CODES`.
  - All emails are unique.
  - Overridden passwords flow into `seedCredentials`.

## Relationships
- `scenarios/accounts.ts` (imported as `@scenarios/accounts`) is the module under test. It supplies `SEED_ADMIN_PASSWORD`, `SEED_USER_PASSWORD`, `SEED_TWO_FACTOR_BACKUP_CODES`, `SEED_STAFF_TOTP_SECRET` and `seedCredentials`. It is also re-imported dynamically after env changes.
- `tests/support/environment.ts` (imported as `@tests/environment`) provides `setEnvironment`, which sets the password override env vars (`undefined` for unset) before each reload.

## Notes
- The overrides are read at module scope, so any case exercising them must reload the module via `reloadWith`. The statically imported constants reflect the environment at first import.
- The password policy comes from `SignupBody` in `@api/schemas.zod`. The policy test matters because the demo profile creates these accounts through the signup schema. A fallback the policy rejects would leave `npm run demo` without the accounts the frontend's e2e logs in as.
