---
source: tests/integration/access.test.ts
source_sha256: e25d3f58bcc95f06f7d838bc14ece968f8e3a1e1ac59f050b0b6649945619833
context_sha256: 0ba45fa301c6917bcc15632343c8c52b84aa06e64fb8e8f8dc8137124cec0384
generated_at: 2026-12-14T15:33:15.771306+00:00
model: claude-code:claude-sonnet-5-5
---

# tests/integration/access.test.ts

## Purpose
Integration tests for the demo seed's authorization side, plus the cross-module invariant it relies on: a role is stored only in the membership row (owned by the access module), never mirrored onto the user document owned by `@modules/users`. Module-scoped tests for the access module's writers (`assignRole`, `revokeRole`, invariants, audit trail) live in `src/modules/access/tests/integration/access.test.ts`. This file keeps only the system-level rule spanning two modules and the demo scenario that seeds both.

## Key elements
- `setupTestDb()` — called at module level to prepare the test database.
- `seedUsers` — local helper wrapping `moduleFixtures.users.seed()`. It is used only by the last test, which compares against user rows.
- `describe('the seeded model')` with four cases, each calling `seedAccessModel()`:
  - **Demo accounts and root's two jobs** — root (`SEED_ADMIN_ID`) has two memberships, `platform/operator` and `tenant/admin`. The customer (`SEED_USER_ID`) has no tenant membership. The editor and moderator each hold exactly one tenant role.
  - **Staff roles** — `SEED_MANAGER_ID` and `SEED_SUPPORT_ID` hold `manager` and `support` in the deployment tenant. `SEED_OPERATOR_ID` has only a `platform/operator` membership and no tenant one.
  - **Idempotency** — seeding twice leaves root with exactly 2 memberships.
  - **Single source of truth** — after seeding users and the access model, the admin's membership role is `admin`, while the user document from `userRepository.findById` has no `role` property.

## Relationships
- `@scenarios/access-model` (`seedAccessModel`) and `@scenarios/accounts` (the `SEED_*_ID` constants) define the demo data under test.
- `@scenarios/index` (`moduleFixtures`) provides the fixtures used to seed the user documents.
- `@modules/access` (`accessService`) is the read API used to inspect memberships.
- `@kernel/access/tenant` provides `DEPLOYMENT_TENANT_ID`, the tenant used in tenant-scoped membership lookups.
- `@modules/users/tests/factories` provides `userRepository`, used to read the user document directly.
- `@tests/setup-test-db` supplies the DB lifecycle, and `@tests/stub` (`asStub`) lets the test read a `role` property that the user type doesn't expose.

## Notes
- Membership lookups take a scope (`'tenant'` or `'platform'`). The test comments say which role a request acts as is decided by the key it asks about.
- A customer is computed from `verifiedAt` rather than from a role, so the customer has no membership.
- Only the last test seeds users. The earlier tests seed just the access model.
