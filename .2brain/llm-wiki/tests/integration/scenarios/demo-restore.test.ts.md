---
source: tests/integration/scenarios/demo-restore.test.ts
source_sha256: f5476beb54e3f5795a69f862da94a2e02cbd813e53c6a07fcf892ee0fbc0506b
context_sha256: 2e1ab9df5eb80855482700e9ddd7e036bf575f26c6566b7a5110b3008959dacb
generated_at: 2026-12-14T15:48:11.769470+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/scenarios/demo-restore.test.ts

## Purpose
Integration test for `restoreScenario('blank')` from the scenarios harness, run against a real database. It calls the function directly rather than over HTTP, because the `installDemo` route that wraps it is only mounted by `scenarios/run-server.ts`, which this suite doesn't boot. Two of the cases then drive a restored database over real HTTP to prove that two specific defects stay closed: a lost index and a stale tenant cache.

## Key elements
- `setupTestDb()`: called once at module level to set up the test database.
- `describe('the \`blank\` scenario')`: after a restore, the user emails must exactly equal the emails in `seedCredentials`, compared sorted, with no filler users. Memberships and locales must be non-empty. Products and orders must be empty.
- `describe('a restore never loses an index')`: after a restore, it posts two signups with the same email to `/account/signup`. The second must return 409, and only one user with that email must exist. This guards against `dropDatabase()` removing the `users_email` unique index. `emptyDatabase()` is what is meant to prevent that.
- `describe('a restore never strands the tenant cache')`: restores twice, authenticates as `admin`, and calls `GET /account`. It expects status 200 and `abilities.tenantId` to equal `DEPLOYMENT_TENANT_ID`.

## Relationships
- `scenarios/support/demo.ts`: supplies `restoreScenario`, the function under test.
- `scenarios/accounts.ts`: supplies `seedCredentials`, the source of truth for which accounts a restore must seed.
- `tests/support/setup-test-db.ts`: provides `setupTestDb` for the real database.
- `tests/support/http.ts` and `tests/support/api.ts`: provide `api()` and `authenticateAs` for the HTTP cases. The test imports them via the `@tests/http` alias.
- `src/modules/users/model.ts`, `src/modules/products/model.ts`, `src/modules/orders/model.ts`, `src/modules/locales/model.ts` and `src/modules/access/model.ts` (`membershipModel`): used to count or query the restored data directly.
- `src/modules/users/tests/factories.ts`: supplies `PLAIN_PASSWORD` for signup payloads.
- `src/kernel/access/tenant.ts`: supplies `DEPLOYMENT_TENANT_ID`, which the tenant-cache test compares against what the API publishes.

## Notes
- Roles are not stored in the database, since presets live only in shared YAML. The test therefore checks memberships rather than roles.
- The tenant-cache test restores twice on purpose. The cache in `resolveDeploymentTenantId` lasts for the process lifetime, so the test checks that a second restore still agrees with it.
- The email check deliberately compares against `seedCredentials` rather than a fixed count, so it keeps working if accounts are added.
